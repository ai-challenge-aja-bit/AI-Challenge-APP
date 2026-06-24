-- ============ generated_videos: unique per-product campaign content ============
ALTER TABLE public.generated_videos
  ADD COLUMN IF NOT EXISTS script text,
  ADD COLUMN IF NOT EXISTS voiceover_text text,
  ADD COLUMN IF NOT EXISTS captions jsonb,
  ADD COLUMN IF NOT EXISTS scenes jsonb,
  ADD COLUMN IF NOT EXISTS strategy text,
  ADD COLUMN IF NOT EXISTS promo_messages jsonb;

-- ============ source / sync readiness ============
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'mobile',
  ADD COLUMN IF NOT EXISTS synced_at timestamptz;

ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'mobile',
  ADD COLUMN IF NOT EXISTS synced_at timestamptz;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'mobile',
  ADD COLUMN IF NOT EXISTS synced_at timestamptz,
  ADD COLUMN IF NOT EXISTS classification text;

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'mobile',
  ADD COLUMN IF NOT EXISTS synced_at timestamptz;

ALTER TABLE public.inventory_transactions
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'mobile';

-- ============ register_sale: accept a sale source ============
CREATE OR REPLACE FUNCTION public.register_sale(
  _product_id uuid,
  _quantity integer,
  _unit_price numeric DEFAULT NULL::numeric,
  _customer_name text DEFAULT NULL::text,
  _customer_phone text DEFAULT NULL::text,
  _payment_method text DEFAULT 'cash'::text,
  _source text DEFAULT 'mobile'::text
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _owner uuid := auth.uid();
  _product public.products;
  _price numeric;
  _total numeric;
  _customer_id uuid;
  _order_id uuid;
BEGIN
  IF _owner IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;

  SELECT * INTO _product FROM public.products WHERE id = _product_id AND owner_id = _owner;
  IF _product.id IS NULL THEN RAISE EXCEPTION 'Produit introuvable'; END IF;
  IF _quantity <= 0 THEN RAISE EXCEPTION 'Quantité invalide'; END IF;
  IF _product.quantity < _quantity THEN
    RAISE EXCEPTION 'Stock insuffisant (% disponibles)', _product.quantity;
  END IF;

  _price := COALESCE(_unit_price, _product.selling_price);
  _total := _price * _quantity;

  IF _customer_phone IS NOT NULL AND length(trim(_customer_phone)) > 0 THEN
    SELECT id INTO _customer_id FROM public.customers
      WHERE owner_id = _owner AND phone = trim(_customer_phone) LIMIT 1;
  END IF;
  IF _customer_id IS NULL AND _customer_name IS NOT NULL AND length(trim(_customer_name)) > 0 THEN
    SELECT id INTO _customer_id FROM public.customers
      WHERE owner_id = _owner AND lower(name) = lower(trim(_customer_name)) LIMIT 1;
  END IF;
  IF _customer_id IS NULL AND (
       (_customer_name IS NOT NULL AND length(trim(_customer_name)) > 0)
       OR (_customer_phone IS NOT NULL AND length(trim(_customer_phone)) > 0)
     ) THEN
    INSERT INTO public.customers (owner_id, name, phone, segment, origin)
      VALUES (_owner, COALESCE(NULLIF(trim(_customer_name), ''), 'Client'),
              NULLIF(trim(_customer_phone), ''), 'New', COALESCE(_source, 'mobile'))
      RETURNING id INTO _customer_id;
  END IF;

  INSERT INTO public.orders (owner_id, customer_id, customer_name, channel, status, total, payment_method, source)
    VALUES (_owner, _customer_id, NULLIF(trim(_customer_name), ''), 'sale', 'confirmed', _total, COALESCE(_payment_method, 'cash'), COALESCE(_source, 'mobile'))
    RETURNING id INTO _order_id;

  INSERT INTO public.order_items (order_id, owner_id, product_id, name, quantity, unit_price, subtotal)
    VALUES (_order_id, _owner, _product.id, _product.name, _quantity, _price, _total);

  INSERT INTO public.sales (owner_id, order_id, product_id, quantity, amount, source)
    VALUES (_owner, _order_id, _product.id, _quantity, _total, COALESCE(_source, 'mobile'));

  INSERT INTO public.inventory_transactions (owner_id, product_id, type, quantity_change, reason, source)
    VALUES (_owner, _product.id, 'sale', -abs(_quantity), 'Vente enregistrée', COALESCE(_source, 'mobile'));

  IF _customer_id IS NOT NULL THEN
    UPDATE public.customers
      SET total_spent = total_spent + _total,
          orders_count = orders_count + 1,
          last_order = now(),
          segment = CASE
            WHEN total_spent + _total >= 500000 THEN 'VIP'
            ELSE 'Loyal' END
      WHERE id = _customer_id;
  END IF;

  RETURN jsonb_build_object(
    'order_id', _order_id,
    'customer_id', _customer_id,
    'total', _total,
    'product', _product.name,
    'quantity', _quantity
  );
END; $function$;

REVOKE ALL ON FUNCTION public.register_sale(uuid, integer, numeric, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_sale(uuid, integer, numeric, text, text, text, text) TO authenticated;

-- ============ Daily automatic classification of products ============
CREATE OR REPLACE FUNCTION public.refresh_product_classifications()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- New Arrival: created within the last 30 days.
  UPDATE public.products
    SET new_arrival = (created_at >= now() - interval '30 days');

  -- Best Seller: top 20% by units sold (last 60 days), per owner, with sales.
  WITH stats AS (
    SELECT p.id, p.owner_id,
      COALESCE(SUM(s.quantity) FILTER (WHERE s.created_at >= now() - interval '60 days'), 0) AS units
    FROM public.products p
    LEFT JOIN public.sales s ON s.product_id = p.id
    GROUP BY p.id, p.owner_id
  ),
  ranked AS (
    SELECT id, percent_rank() OVER (PARTITION BY owner_id ORDER BY units) AS pr
    FROM stats WHERE units > 0
  )
  UPDATE public.products p
    SET best_seller = EXISTS (SELECT 1 FROM ranked r WHERE r.id = p.id AND r.pr >= 0.8);

  -- Single AI classification label.
  WITH stats AS (
    SELECT p.id, p.owner_id, p.created_at, p.best_seller,
      COALESCE(SUM(s.quantity),0) AS total_units,
      COALESCE(SUM(s.quantity) FILTER (WHERE s.created_at >= now() - interval '30 days'),0) AS u30,
      COALESCE(SUM(s.quantity) FILTER (WHERE s.created_at >= now() - interval '60 days' AND s.created_at < now() - interval '30 days'),0) AS u_prev,
      MAX(s.created_at) AS last_sale
    FROM public.products p
    LEFT JOIN public.sales s ON s.product_id = p.id
    GROUP BY p.id, p.owner_id, p.created_at, p.best_seller
  )
  UPDATE public.products p
    SET classification = CASE
      WHEN st.total_units = 0 AND st.created_at < now() - interval '30 days' THEN 'dead_stock'
      WHEN st.last_sale IS NOT NULL AND st.last_sale < now() - interval '45 days' THEN 'dead_stock'
      WHEN st.best_seller THEN 'best_seller'
      WHEN st.u_prev > 0 AND st.u30 > st.u_prev * 1.2 THEN 'trending'
      WHEN st.created_at >= now() - interval '30 days' THEN 'new_arrival'
      WHEN st.u30 = 0 OR (st.last_sale IS NOT NULL AND st.last_sale < now() - interval '21 days') THEN 'slow_moving'
      ELSE 'stable'
    END
  FROM stats st WHERE st.id = p.id;
END; $function$;

-- Run once now so existing products get labelled immediately.
SELECT public.refresh_product_classifications();

-- Schedule the daily recalculation (SQL-only task).
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.unschedule('refresh-product-classifications')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'refresh-product-classifications');
SELECT cron.schedule(
  'refresh-product-classifications',
  '0 1 * * *',
  $$ SELECT public.refresh_product_classifications(); $$
);