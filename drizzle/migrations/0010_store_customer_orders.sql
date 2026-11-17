ALTER TABLE public.store_access_codes
  ADD COLUMN IF NOT EXISTS first_access_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_access_at timestamptz;

CREATE TABLE public.store_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number bigint GENERATED ALWAYS AS IDENTITY (START WITH 1001) UNIQUE,
  code_id uuid NOT NULL REFERENCES public.store_access_codes(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'recebido' CHECK (status IN ('recebido','confirmado','em_entrega','entregue','cancelado')),
  payment_status text NOT NULL DEFAULT 'pendente' CHECK (payment_status IN ('pendente','pago')),
  total numeric NOT NULL DEFAULT 0,
  item_count integer NOT NULL DEFAULT 0,
  delivery_date date,
  delivered_at timestamptz,
  admin_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_orders_code_idx ON public.store_orders(code_id, created_at DESC);

CREATE TABLE public.store_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.store_orders(id) ON DELETE CASCADE,
  product_id uuid,
  product_name text NOT NULL,
  category text NOT NULL DEFAULT '',
  unit_price numeric NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total numeric NOT NULL
);
CREATE INDEX store_order_items_order_idx ON public.store_order_items(order_id);

GRANT SELECT, UPDATE, DELETE ON public.store_orders TO authenticated;
GRANT SELECT, DELETE ON public.store_order_items TO authenticated;
GRANT ALL ON public.store_orders TO service_role;
GRANT ALL ON public.store_order_items TO service_role;

ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins read store orders" ON public.store_orders FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update store orders" ON public.store_orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete store orders" ON public.store_orders FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins read store order items" ON public.store_order_items FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete store order items" ON public.store_order_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.store_orders_touch()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.status = 'entregue' AND OLD.status IS DISTINCT FROM 'entregue' THEN NEW.delivered_at := now(); END IF;
  IF NEW.status <> 'entregue' THEN NEW.delivered_at := NULL; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER store_orders_touch BEFORE UPDATE ON public.store_orders FOR EACH ROW EXECUTE FUNCTION public.store_orders_touch();

CREATE OR REPLACE FUNCTION public.open_store_access(customer_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE selected_id uuid; issued uuid;
BEGIN
 IF length(customer_code) > 32 THEN RETURN NULL; END IF;
 SELECT id INTO selected_id FROM public.store_access_codes WHERE code = upper(trim(customer_code)) AND active;
 IF selected_id IS NULL THEN RETURN NULL; END IF;
 DELETE FROM public.store_access_sessions WHERE expires_at < now();
 UPDATE public.store_access_codes SET first_access_at = coalesce(first_access_at, now()), last_access_at = now() WHERE id = selected_id;
 INSERT INTO public.store_access_sessions(code_id) VALUES (selected_id) RETURNING token INTO issued;
 RETURN issued;
END $function$;

CREATE OR REPLACE FUNCTION public.store_session_code(access_token uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT c.id FROM public.store_access_sessions s JOIN public.store_access_codes c ON c.id = s.code_id
  WHERE s.token = access_token AND s.expires_at > now() AND c.active;
$$;
REVOKE EXECUTE ON FUNCTION public.store_session_code(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.place_store_order(access_token uuid, items jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  customer uuid; new_id uuid; new_number bigint; entry jsonb; qty integer; prod record;
  order_total numeric := 0; units integer := 0;
BEGIN
  customer := public.store_session_code(access_token);
  IF customer IS NULL THEN RAISE EXCEPTION 'Acesso expirado' USING ERRCODE = '28000'; END IF;
  IF jsonb_typeof(items) <> 'array' OR jsonb_array_length(items) < 1 OR jsonb_array_length(items) > 200 THEN
    RAISE EXCEPTION 'Pedido inválido';
  END IF;
  INSERT INTO public.store_orders(code_id) VALUES (customer) RETURNING id, order_number INTO new_id, new_number;
  FOR entry IN SELECT * FROM jsonb_array_elements(items) LOOP
    qty := (entry->>'quantity')::integer;
    IF qty IS NULL OR qty < 1 OR qty > 999 THEN RAISE EXCEPTION 'Quantidade inválida'; END IF;
    SELECT id, name, category, price INTO prod FROM public.products WHERE id = (entry->>'product_id')::uuid AND active;
    IF prod.id IS NULL OR prod.price IS NULL OR prod.price <= 0 THEN RAISE EXCEPTION 'Produto indisponível'; END IF;
    INSERT INTO public.store_order_items(order_id, product_id, product_name, category, unit_price, quantity, line_total)
      VALUES (new_id, prod.id, prod.name, prod.category, prod.price, qty, prod.price * qty);
    order_total := order_total + prod.price * qty;
    units := units + qty;
  END LOOP;
  UPDATE public.store_orders SET total = order_total, item_count = units WHERE id = new_id;
  RETURN jsonb_build_object('id', new_id, 'order_number', new_number, 'total', order_total);
END $$;

CREATE OR REPLACE FUNCTION public.get_store_customer_area(access_token uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE customer uuid; result jsonb;
BEGIN
  customer := public.store_session_code(access_token);
  IF customer IS NULL THEN RETURN NULL; END IF;
  SELECT jsonb_build_object(
    'customer_name', c.customer_name,
    'customer_since', coalesce(c.first_access_at, c.created_at),
    'orders', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', o.id, 'order_number', o.order_number, 'status', o.status, 'payment_status', o.payment_status,
        'total', o.total, 'item_count', o.item_count, 'delivery_date', o.delivery_date, 'delivered_at', o.delivered_at,
        'note', o.admin_note, 'created_at', o.created_at,
        'items', coalesce((SELECT jsonb_agg(jsonb_build_object('product_name', i.product_name, 'category', i.category, 'unit_price', i.unit_price, 'quantity', i.quantity, 'line_total', i.line_total) ORDER BY i.product_name) FROM public.store_order_items i WHERE i.order_id = o.id), '[]'::jsonb)
      ) ORDER BY o.created_at DESC) FROM public.store_orders o WHERE o.code_id = c.id
    ), '[]'::jsonb)
  ) INTO result FROM public.store_access_codes c WHERE c.id = customer;
  RETURN result;
END $$;

GRANT EXECUTE ON FUNCTION public.place_store_order(uuid, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_store_customer_area(uuid) TO anon, authenticated;