
-- Fix "permission denied for function has_role" from storage policies
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated, service_role;

-- Allow tenant owners to manage their own APK files inside the apks bucket.
-- Convention: object name must start with "tenants/<tenant_id>/"
DROP POLICY IF EXISTS "tenant owners read own apks" ON storage.objects;
CREATE POLICY "tenant owners read own apks"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'apks'
  AND EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.owner_user_id = auth.uid()
      AND storage.objects.name LIKE 'tenants/' || t.id::text || '/%'
  )
);

DROP POLICY IF EXISTS "tenant owners upload own apks" ON storage.objects;
CREATE POLICY "tenant owners upload own apks"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'apks'
  AND EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.owner_user_id = auth.uid()
      AND storage.objects.name LIKE 'tenants/' || t.id::text || '/%'
  )
);

DROP POLICY IF EXISTS "tenant owners update own apks" ON storage.objects;
CREATE POLICY "tenant owners update own apks"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'apks'
  AND EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.owner_user_id = auth.uid()
      AND storage.objects.name LIKE 'tenants/' || t.id::text || '/%'
  )
)
WITH CHECK (
  bucket_id = 'apks'
  AND EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.owner_user_id = auth.uid()
      AND storage.objects.name LIKE 'tenants/' || t.id::text || '/%'
  )
);

DROP POLICY IF EXISTS "tenant owners delete own apks" ON storage.objects;
CREATE POLICY "tenant owners delete own apks"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'apks'
  AND EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.owner_user_id = auth.uid()
      AND storage.objects.name LIKE 'tenants/' || t.id::text || '/%'
  )
);
