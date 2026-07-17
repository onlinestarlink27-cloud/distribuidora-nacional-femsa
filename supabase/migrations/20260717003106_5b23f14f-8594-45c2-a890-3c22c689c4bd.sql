
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS tenants_owner_user_id_idx ON public.tenants(owner_user_id);

-- Tenant owner can read own tenant even if inactive
DROP POLICY IF EXISTS "tenant owner reads own" ON public.tenants;
CREATE POLICY "tenant owner reads own" ON public.tenants
  FOR SELECT TO authenticated
  USING (owner_user_id = auth.uid());

-- Tenant owner can update own tenant (limited fields enforced in app; RLS allows row scope)
DROP POLICY IF EXISTS "tenant owner updates own" ON public.tenants;
CREATE POLICY "tenant owner updates own" ON public.tenants
  FOR UPDATE TO authenticated
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

-- Seed default_apk_path key in site_settings if missing
INSERT INTO public.site_settings (key, value) VALUES ('default_apk_path', '')
ON CONFLICT (key) DO NOTHING;
