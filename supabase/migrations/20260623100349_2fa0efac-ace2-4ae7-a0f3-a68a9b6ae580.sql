ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS gender text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text;

CREATE OR REPLACE FUNCTION public.register_sale(
  _product_id uuid,
  _quantity integer,
  _unit_price numeric DEFAULT NULL,
  _customer_name text DEFAULT NULL,
  _customer_phone text DEFAULT NULL,
  _payment_method text DEFAULT 'cash'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
    INSERT INTO public.customers (owner_id, name, phone, segment)
      VALUES (_owner, COALESCE(NULLIF(trim(_customer_name), ''), 'Client'),
              NULLIF(trim(_customer_phone), ''), 'New')
      RETURNING id INTO _customer_id;
  END IF;

  INSERT INTO public.orders (owner_id, customer_id, customer_name, channel, status, total, payment_method)
    VALUES (_owner, _customer_id, NULLIF(trim(_customer_name), ''), 'sale', 'confirmed', _total, COALESCE(_payment_method, 'cash'))
    RETURNING id INTO _order_id;

  INSERT INTO public.order_items (order_id, owner_id, product_id, name, quantity, unit_price, subtotal)
    VALUES (_order_id, _owner, _product.id, _product.name, _quantity, _price, _total);

  INSERT INTO public.sales (owner_id, order_id, product_id, quantity, amount)
    VALUES (_owner, _order_id, _product.id, _quantity, _total);

  INSERT INTO public.inventory_transactions (owner_id, product_id, type, quantity_change, reason)
    VALUES (_owner, _product.id, 'sale', -abs(_quantity), 'Vente enregistrée');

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
END; $$;

GRANT EXECUTE ON FUNCTION public.register_sale(uuid, integer, numeric, text, text, text) TO authenticated;