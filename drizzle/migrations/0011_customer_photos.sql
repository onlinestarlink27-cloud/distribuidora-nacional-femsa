ALTER TABLE public.store_access_codes ADD COLUMN IF NOT EXISTS photo_path text, ADD COLUMN IF NOT EXISTS background_path text;
CREATE POLICY "admins manage customer photos" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'customer-photos' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'customer-photos' AND public.has_role(auth.uid(), 'admin'));