CREATE POLICY "read product-media" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'product-media');
CREATE POLICY "insert own product-media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "update own product-media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "delete own product-media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-media' AND (storage.foldername(name))[1] = auth.uid()::text);