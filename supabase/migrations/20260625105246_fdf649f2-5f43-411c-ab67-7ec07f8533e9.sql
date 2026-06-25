
ALTER TABLE public.marketing_campaigns
  ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reach integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS clicks integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS conversions integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS revenue numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sent_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_orders_owner_source ON public.orders(owner_id, source);
CREATE INDEX IF NOT EXISTS idx_customers_owner_origin ON public.customers(owner_id, origin);

-- Per-channel sales/customer/conversion summary for the marketing command center.
CREATE OR REPLACE FUNCTION public.channel_summary(_days integer DEFAULT 30)
RETURNS TABLE (
  channel text,
  orders bigint,
  revenue numeric,
  customers bigint,
  units bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH o AS (
    SELECT source AS channel, count(*) AS orders, coalesce(sum(total),0) AS revenue
    FROM public.orders
    WHERE owner_id = auth.uid()
      AND created_at >= now() - (_days || ' days')::interval
    GROUP BY source
  ),
  c AS (
    SELECT origin AS channel, count(*) AS customers
    FROM public.customers
    WHERE owner_id = auth.uid()
      AND created_at >= now() - (_days || ' days')::interval
    GROUP BY origin
  ),
  s AS (
    SELECT source AS channel, coalesce(sum(quantity),0) AS units
    FROM public.sales
    WHERE owner_id = auth.uid()
      AND created_at >= now() - (_days || ' days')::interval
    GROUP BY source
  )
  SELECT
    coalesce(o.channel, c.channel, s.channel) AS channel,
    coalesce(o.orders, 0) AS orders,
    coalesce(o.revenue, 0) AS revenue,
    coalesce(c.customers, 0) AS customers,
    coalesce(s.units, 0) AS units
  FROM o
  FULL OUTER JOIN c ON c.channel = o.channel
  FULL OUTER JOIN s ON s.channel = coalesce(o.channel, c.channel)
  WHERE coalesce(o.channel, c.channel, s.channel) IS NOT NULL;
$$;

GRANT EXECUTE ON FUNCTION public.channel_summary(integer) TO authenticated;
