
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  apk_path text,
  apk_version text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.tenants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenants TO authenticated;
GRANT ALL ON public.tenants TO service_role;

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read active tenants"
ON public.tenants FOR SELECT TO anon, authenticated
USING (active = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins insert tenants"
ON public.tenants FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins update tenants"
ON public.tenants FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins delete tenants"
ON public.tenants FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER tenants_set_updated_at
BEFORE UPDATE ON public.tenants
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage policies for apks bucket
CREATE POLICY "admins read apks"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'apks' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins upload apks"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'apks' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins update apks"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'apks' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'apks' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins delete apks"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'apks' AND public.has_role(auth.uid(), 'admin'));

-- Grant admin role to requested email
CREATE OR REPLACE FUNCTION public.assign_admin_on_signup()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email IN ('admin@distribuidora.local', 'empresaonline43@gmail.com') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created_assign_admin ON auth.users;
CREATE TRIGGER on_auth_user_created_assign_admin
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.assign_admin_on_signup();
