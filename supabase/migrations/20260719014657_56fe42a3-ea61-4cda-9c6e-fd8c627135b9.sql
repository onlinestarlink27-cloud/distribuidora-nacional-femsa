CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

DROP POLICY IF EXISTS "public read active tenants" ON public.tenants;
CREATE POLICY "public read active tenants"
ON public.tenants
FOR SELECT
TO anon, authenticated
USING (active = true);

DROP POLICY IF EXISTS "admins read all tenants" ON public.tenants;
CREATE POLICY "admins read all tenants"
ON public.tenants
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));