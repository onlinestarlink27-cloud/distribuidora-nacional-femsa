CREATE OR REPLACE FUNCTION public.save_lead(
  _id uuid,
  _tenant_code text,
  _full_name text,
  _phone text,
  _doc text,
  _business_name text,
  _city text,
  _address text,
  _status text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tid uuid;
BEGIN
  IF _status NOT IN ('digitando', 'concluido') THEN
    RAISE EXCEPTION 'status invalido';
  END IF;

  SELECT t.id INTO _tid FROM public.tenants t WHERE t.code = coalesce(_tenant_code, '') AND t.active;

  INSERT INTO public.leads (id, tenant_id, tenant_code, full_name, phone, doc, business_name, city, address, status)
  VALUES (
    _id,
    _tid,
    left(coalesce(_tenant_code, ''), 40),
    left(coalesce(_full_name, ''), 120),
    left(coalesce(_phone, ''), 20),
    left(coalesce(_doc, ''), 40),
    left(coalesce(_business_name, ''), 120),
    left(coalesce(_city, ''), 90),
    left(coalesce(_address, ''), 200),
    _status
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = left(coalesce(_full_name, ''), 120),
    phone = left(coalesce(_phone, ''), 20),
    doc = left(coalesce(_doc, ''), 40),
    business_name = left(coalesce(_business_name, ''), 120),
    city = left(coalesce(_city, ''), 90),
    address = left(coalesce(_address, ''), 200),
    status = _status,
    updated_at = now()
  WHERE public.leads.status = 'digitando';
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_lead(uuid, text, text, text, text, text, text, text, text) TO anon, authenticated, service_role;

REVOKE INSERT, UPDATE ON public.leads FROM anon;
DROP POLICY IF EXISTS "anyone can start a lead" ON public.leads;
DROP POLICY IF EXISTS "anyone can finish a draft lead" ON public.leads;