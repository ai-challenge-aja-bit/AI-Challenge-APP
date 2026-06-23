REVOKE EXECUTE ON FUNCTION public.register_sale(uuid, integer, numeric, text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.register_sale(uuid, integer, numeric, text, text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.register_sale(uuid, integer, numeric, text, text, text) TO authenticated;