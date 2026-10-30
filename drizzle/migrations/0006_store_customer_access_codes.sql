CREATE TABLE public.store_access_codes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), customer_name text NOT NULL, code text NOT NULL UNIQUE, active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, UPDATE, DELETE ON public.store_access_codes TO authenticated;
GRANT ALL ON public.store_access_codes TO service_role;
ALTER TABLE public.store_access_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage store codes" ON public.store_access_codes FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE public.store_access_sessions (token uuid PRIMARY KEY DEFAULT gen_random_uuid(), code_id uuid NOT NULL REFERENCES public.store_access_codes(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL DEFAULT now() + interval '8 hours');
GRANT ALL ON public.store_access_sessions TO service_role;
ALTER TABLE public.store_access_sessions ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.generate_store_access_code(customer_name text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE generated text;
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF length(trim(customer_name)) < 1 OR length(customer_name) > 120 THEN RAISE EXCEPTION 'Informe o nome do cliente'; END IF;
 LOOP
 generated := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16));
 EXIT WHEN NOT EXISTS (SELECT 1 FROM public.store_access_codes c WHERE c.code = generated);
 END LOOP;
 INSERT INTO public.store_access_codes(customer_name, code) VALUES (trim(customer_name), generated);
 RETURN generated;
END $$;
REVOKE ALL ON FUNCTION public.generate_store_access_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_store_access_code(text) TO authenticated;
CREATE FUNCTION public.open_store_access(customer_code text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE selected_id uuid; issued uuid;
BEGIN
 IF length(customer_code) > 32 THEN RETURN NULL; END IF;
 SELECT id INTO selected_id FROM public.store_access_codes WHERE code = upper(trim(customer_code)) AND active;
 IF selected_id IS NULL THEN RETURN NULL; END IF;
 DELETE FROM public.store_access_sessions WHERE expires_at < now();
 INSERT INTO public.store_access_sessions(code_id) VALUES (selected_id) RETURNING token INTO issued;
 RETURN issued;
END $$;
REVOKE ALL ON FUNCTION public.open_store_access(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.open_store_access(text) TO anon, authenticated;
CREATE FUNCTION public.check_store_access(access_token uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS(SELECT 1 FROM public.store_access_sessions s JOIN public.store_access_codes c ON c.id = s.code_id WHERE s.token = access_token AND s.expires_at > now() AND c.active);
$$;
REVOKE ALL ON FUNCTION public.check_store_access(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_store_access(uuid) TO anon, authenticated;