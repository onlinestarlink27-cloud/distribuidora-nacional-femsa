DROP POLICY IF EXISTS "public read home apks" ON storage.objects;
CREATE POLICY "public read home apks"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'apks' AND name LIKE '\_home/%' ESCAPE '\');

DROP POLICY IF EXISTS "public read tenant apks" ON storage.objects;
CREATE POLICY "public read tenant apks"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'apks' AND name LIKE 'tenants/%');