CREATE POLICY "read visible product images" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM public.products p WHERE p.active AND p.image_url = 'storage:' || storage.objects.name));
ALTER TABLE public.products ADD CONSTRAINT products_nonnegative_price CHECK (price IS NULL OR price >= 0);
ALTER TABLE public.products ADD CONSTRAINT products_name_required CHECK (length(trim(name)) > 0);
CREATE INDEX products_display_order ON public.products (active, sort_order);