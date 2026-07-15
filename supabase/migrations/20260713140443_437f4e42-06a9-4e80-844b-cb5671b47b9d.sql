
GRANT SELECT, INSERT, UPDATE ON public.site_settings TO authenticated;

DROP POLICY IF EXISTS "authenticated can upsert settings" ON public.site_settings;
CREATE POLICY "authenticated can upsert settings"
ON public.site_settings
FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated can update settings" ON public.site_settings;
CREATE POLICY "authenticated can update settings"
ON public.site_settings
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
