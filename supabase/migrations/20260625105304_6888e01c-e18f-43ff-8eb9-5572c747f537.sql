REVOKE EXECUTE ON FUNCTION public.channel_summary(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.channel_summary(integer) TO authenticated;