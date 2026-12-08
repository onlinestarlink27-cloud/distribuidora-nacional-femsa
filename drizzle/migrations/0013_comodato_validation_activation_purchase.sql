ALTER TABLE public.store_access_codes ADD COLUMN comodato_validated_at timestamptz;
UPDATE public.store_access_codes c SET comodato_validated_at = now() WHERE EXISTS (SELECT 1 FROM public.store_orders o WHERE o.code_id = c.id);

CREATE OR REPLACE FUNCTION public.get_store_customer_area(access_token uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE customer uuid; result jsonb;
BEGIN
  customer := public.store_session_code(access_token);
  IF customer IS NULL THEN RETURN NULL; END IF;
  SELECT jsonb_build_object(
    'customer_name', c.customer_name,
    'customer_since', coalesce(c.first_access_at, c.created_at),
    'comodato_validated', c.comodato_validated_at IS NOT NULL,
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
END $function$;

CREATE OR REPLACE FUNCTION public.place_store_order(access_token uuid, items jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  customer uuid; new_id uuid; new_number bigint; entry jsonb; qty integer; prod record;
  order_total numeric := 0; units integer := 0; validated boolean; has_orders boolean;
BEGIN
  customer := public.store_session_code(access_token);
  IF customer IS NULL THEN RAISE EXCEPTION 'Acesso expirado' USING ERRCODE = '28000'; END IF;
  SELECT comodato_validated_at IS NOT NULL INTO validated FROM public.store_access_codes WHERE id = customer;
  IF NOT coalesce(validated, false) THEN RAISE EXCEPTION 'Comodato pendente'; END IF;
  IF jsonb_typeof(items) <> 'array' OR jsonb_array_length(items) < 1 OR jsonb_array_length(items) > 200 THEN
    RAISE EXCEPTION 'Pedido inválido';
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.store_orders WHERE code_id = customer AND status <> 'cancelado') INTO has_orders;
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
  IF NOT has_orders AND order_total < 200 THEN RAISE EXCEPTION 'Compra de ativação mínima'; END IF;
  UPDATE public.store_orders SET total = order_total, item_count = units WHERE id = new_id;
  RETURN jsonb_build_object('id', new_id, 'order_number', new_number, 'total', order_total);
END $function$;