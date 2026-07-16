ALTER TABLE public.tenants REPLICA IDENTITY FULL;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'tenants'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.tenants';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS tenants_code_unique ON public.tenants (code);