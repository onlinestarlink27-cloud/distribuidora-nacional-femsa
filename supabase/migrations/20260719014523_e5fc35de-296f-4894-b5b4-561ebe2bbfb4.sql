DROP POLICY IF EXISTS "public read all apks" ON storage.objects;
CREATE POLICY "public read all apks"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'apks');