ALTER TABLE public.leads ADD COLUMN category text NOT NULL DEFAULT '', ADD COLUMN submitted_at timestamptz, ADD COLUMN approved_at timestamptz, ADD COLUMN store_code_id uuid REFERENCES public.store_access_codes(id) ON DELETE SET NULL;
CREATE INDEX leads_store_code_id_idx ON public.leads(store_code_id);
CREATE OR REPLACE FUNCTION public.finish_registration(_id uuid, _token uuid, _category text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF _category NOT IN ('','Adega','Padaria','Mercearia','Supermercado','Outros') THEN RAISE EXCEPTION 'Categoria inválida'; END IF;
UPDATE public.leads SET category=_category, submitted_at=coalesce(submitted_at,now()) WHERE id=_id AND photo_upload_token=_token AND created_at > now()-interval '30 days' AND status='concluido' AND approved_at IS NULL;
IF NOT FOUND THEN RAISE EXCEPTION 'Cadastro inválido'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.approve_registration(_id uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE l public.leads; generated text; cid uuid; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Acesso negado'; END IF;
SELECT * INTO l FROM public.leads WHERE id=_id FOR UPDATE;
IF l.id IS NULL OR l.status <> 'concluido' THEN RAISE EXCEPTION 'Finalize o cadastro antes de aprovar'; END IF;
IF l.store_code_id IS NOT NULL THEN SELECT code INTO generated FROM public.store_access_codes WHERE id=l.store_code_id; RETURN generated; END IF;
generated:=public.generate_store_access_code(coalesce(nullif(trim(l.business_name),''),nullif(trim(l.full_name),''),'Cliente'));
SELECT id INTO cid FROM public.store_access_codes WHERE code=generated;
UPDATE public.leads SET approved_at=now(),store_code_id=cid WHERE id=_id;
RETURN generated;
END $$;
CREATE OR REPLACE FUNCTION public.registration_progress(_id uuid,_token uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT jsonb_build_object('business_name',l.business_name,'full_name',l.full_name,'phone',l.phone,'category',l.category,'submitted_at',coalesce(l.submitted_at,l.updated_at),'approved',l.approved_at IS NOT NULL AND c.active,'customer_code',CASE WHEN l.approved_at IS NOT NULL AND c.active THEN c.code ELSE NULL END)
FROM public.leads l LEFT JOIN public.store_access_codes c ON c.id=l.store_code_id WHERE l.id=_id AND l.photo_upload_token=_token AND l.created_at>now()-interval '30 days' AND l.status='concluido'; $$;
REVOKE ALL ON FUNCTION public.approve_registration(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.approve_registration(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.finish_registration(uuid,uuid,text), public.registration_progress(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finish_registration(uuid,uuid,text), public.registration_progress(uuid,uuid) TO anon,authenticated;