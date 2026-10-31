ALTER TABLE public.leads ADD COLUMN facade_photo_path text, ADD COLUMN photo_upload_token uuid NOT NULL DEFAULT gen_random_uuid();
CREATE OR REPLACE FUNCTION public.create_registration_draft(_tenant_code text DEFAULT '') RETURNS TABLE(id uuid, upload_token uuid) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_id uuid := gen_random_uuid(); token uuid := gen_random_uuid(); tid uuid;
BEGIN
 IF length(_tenant_code) > 40 THEN RAISE EXCEPTION 'Código inválido'; END IF;
 SELECT t.id INTO tid FROM public.tenants t WHERE t.code = _tenant_code AND t.active;
 INSERT INTO public.leads(id, tenant_id, tenant_code, photo_upload_token) VALUES(new_id, tid, coalesce(_tenant_code,''), token);
 RETURN QUERY SELECT new_id, token;
END $$;
REVOKE ALL ON FUNCTION public.create_registration_draft(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_registration_draft(text) TO anon, authenticated, service_role;
CREATE POLICY "Responsible users read facade photos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'lead-photos' AND EXISTS (SELECT 1 FROM public.leads l WHERE l.facade_photo_path = name));