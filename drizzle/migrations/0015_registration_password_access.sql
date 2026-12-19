CREATE TABLE public.registration_credentials (lead_id uuid PRIMARY KEY REFERENCES public.leads(id) ON DELETE CASCADE, document text NOT NULL UNIQUE, password_hash text NOT NULL);
GRANT ALL ON public.registration_credentials TO service_role;
ALTER TABLE public.registration_credentials ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.set_registration_password(_id uuid, _token uuid, _password text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE d text; existing record;
BEGIN
 IF length(_password)<8 OR octet_length(_password)>72 THEN RAISE EXCEPTION 'Use uma senha com pelo menos 8 caracteres e até 72 bytes'; END IF;
 SELECT regexp_replace(doc,'[^0-9]','','g') INTO d FROM public.leads WHERE id=_id AND photo_upload_token=_token AND status='concluido' AND created_at>now()-interval '30 days';
 IF d IS NULL OR length(d) NOT IN (11,14) THEN RAISE EXCEPTION 'Cadastro inválido'; END IF;
 SELECT * INTO existing FROM public.registration_credentials WHERE lead_id=_id;
 IF FOUND THEN
  IF existing.password_hash=extensions.crypt(_password,existing.password_hash) THEN RETURN; END IF;
  RAISE EXCEPTION 'Este cadastro já possui senha';
 END IF;
 INSERT INTO public.registration_credentials(lead_id,document,password_hash) VALUES(_id,d,extensions.crypt(_password,extensions.gen_salt('bf',12)));
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Documento já possui acesso. Entre em Já sou cliente ou fale com o suporte';
END $$;
CREATE OR REPLACE FUNCTION public.login_registration(_document text, _password text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE c record; result jsonb; d text;
BEGIN
 d:=regexp_replace(_document,'[^0-9]','','g');
 IF length(d) NOT IN (11,14) OR length(_password)<8 OR octet_length(_password)>72 THEN RETURN NULL; END IF;
 SELECT * INTO c FROM public.registration_credentials WHERE document=d;
 IF NOT FOUND THEN PERFORM extensions.crypt(_password,'$2a$12$abcdefghijklmnopqrstuu'); RETURN NULL; END IF;
 IF c.password_hash<>extensions.crypt(_password,c.password_hash) THEN RETURN NULL; END IF;
 SELECT jsonb_build_object('id',id,'token',photo_upload_token) INTO result FROM public.leads WHERE id=c.lead_id AND status='concluido' AND created_at>now()-interval '30 days';
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.set_registration_password(uuid,uuid,text), public.login_registration(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_registration_password(uuid,uuid,text), public.login_registration(text,text) TO anon, authenticated, service_role;