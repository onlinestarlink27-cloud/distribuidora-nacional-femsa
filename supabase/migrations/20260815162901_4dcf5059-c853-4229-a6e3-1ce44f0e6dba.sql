CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  tenant_code text NOT NULL DEFAULT '',
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  doc text NOT NULL DEFAULT '',
  business_name text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'digitando',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT, UPDATE ON public.leads TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT ALL ON public.leads TO service_role;

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone can start a lead" ON public.leads
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'digitando');

CREATE POLICY "anyone can finish a draft lead" ON public.leads
  FOR UPDATE TO anon, authenticated
  USING (status = 'digitando')
  WITH CHECK (status IN ('digitando', 'concluido'));

CREATE POLICY "admins read leads" ON public.leads
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "tenant owner reads own leads" ON public.leads
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = leads.tenant_id AND t.owner_user_id = auth.uid()
  ));

CREATE POLICY "admins delete leads" ON public.leads
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER leads_set_updated_at BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX leads_created_at_idx ON public.leads (created_at DESC);
CREATE INDEX leads_tenant_id_idx ON public.leads (tenant_id);

ALTER TABLE public.leads REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.leads;

DROP POLICY IF EXISTS "public read active tenants" ON public.tenants;

CREATE OR REPLACE FUNCTION public.get_tenant_public(_code text)
RETURNS TABLE (id uuid, code text, name text, phone text, apk_path text, apk_version text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT t.id, t.code, t.name, t.phone, t.apk_path, t.apk_version
  FROM public.tenants t
  WHERE t.code = _code AND t.active
$$;

GRANT EXECUTE ON FUNCTION public.get_tenant_public(text) TO anon, authenticated, service_role;