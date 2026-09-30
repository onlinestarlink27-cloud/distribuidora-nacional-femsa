DROP POLICY IF EXISTS "public can read settings" ON public.site_settings;
CREATE POLICY "public can read public settings" ON public.site_settings
FOR SELECT TO anon, authenticated
USING (key IN ('whatsapp_phone','default_apk_path','default_apk_url'));
CREATE POLICY "admins read all settings" ON public.site_settings
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));