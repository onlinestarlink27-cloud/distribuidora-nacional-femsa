CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Refrigerantes',
  description text NOT NULL DEFAULT '',
  price numeric,
  image_url text NOT NULL DEFAULT '',
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active products" ON public.products FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update products" ON public.products FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins delete products" ON public.products FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
ALTER TABLE public.products REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;

CREATE POLICY "admins upload product images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='product-images' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update product images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='product-images' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins delete product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='product-images' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins read product images" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='product-images' AND public.has_role(auth.uid(),'admin'));

INSERT INTO public.products (name, category, description, image_url, sort_order)
SELECT * FROM (VALUES
 ('Coca-Cola Lata 350ml','Refrigerantes','Fardo com 12 latas','asset:coca',1),
 ('Coca-Cola 600ml','Refrigerantes','Fardo com 12 garrafas','asset:coca',2),
 ('Coca-Cola 1L','Refrigerantes','Fardo com 6 garrafas','asset:coca',3),
 ('Coca-Cola 2L','Refrigerantes','Fardo com 6 garrafas','asset:coca',4),
 ('Coca-Cola Zero 2L','Refrigerantes','Fardo com 6 garrafas, sem açúcar','asset:coca',5),
 ('Fanta Laranja 2L','Refrigerantes','Fardo com 6 garrafas','asset:fanta',6),
 ('Fanta Uva 2L','Refrigerantes','Fardo com 6 garrafas','asset:fanta',7),
 ('Fanta Guaraná 2L','Refrigerantes','Fardo com 6 garrafas','asset:fanta',8),
 ('Sprite 2L','Refrigerantes','Fardo com 6 garrafas','asset:sprite',9),
 ('Kuat Guaraná 2L','Refrigerantes','Fardo com 6 garrafas','asset:fanta',10),
 ('Schweppes Citrus 350ml','Refrigerantes','Fardo com 12 latas','asset:sprite',11),
 ('Del Valle 1L','Sucos e Águas','Caixa com 6 unidades','asset:water',12),
 ('Água Crystal 500ml','Sucos e Águas','Fardo com 12 garrafas','asset:water',13),
 ('Powerade 500ml','Energéticos','Fardo com 6 garrafas','asset:water',14),
 ('Monster Energy 473ml','Energéticos','Fardo com 6 latas','asset:sprite',15),
 ('Freezer expositor Coca-Cola','Equipamentos','Freezer vertical com porta de vidro','asset:freezer',16),
 ('Kit mesa e cadeira','Equipamentos','Mesa + 4 cadeiras Coca-Cola','asset:kit',17),
 ('Kit mesa de madeira','Equipamentos','Mesa de madeira + bancos','asset:kitmadeira',18),
 ('Banner Coca-Cola','Material de divulgação','Banner para fachada ou interior','asset:banner',19),
 ('Placa de fachada','Material de divulgação','Placa luminosa personalizada','asset:banner',20)
) v(name, category, description, image_url, sort_order);