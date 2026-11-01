DROP POLICY IF EXISTS "Responsible users read facade photos" ON storage.objects;
CREATE POLICY "Responsible users read facade photos" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'lead-photos' AND (
    public.has_role((select auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.leads l JOIN public.tenants t ON t.id = l.tenant_id
      WHERE l.facade_photo_path = storage.objects.name AND t.owner_user_id = (select auth.uid())
    )
  )
);