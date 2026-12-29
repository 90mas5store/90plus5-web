-- Llegada de camisas: se marca cada una y el pedido avanza solo cuando están todas
-- 90+5 Store
--
-- Aplicar ANTES de desplegar el código que la acompaña: la vista de camisas lee `received_quantity`.
-- La versión anterior del sitio sigue funcionando igual con esta migración aplicada.

BEGIN;

ALTER TABLE public.order_items
    ADD COLUMN IF NOT EXISTS received_quantity smallint NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS received_at timestamptz;

ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_received_quantity_check;
ALTER TABLE public.order_items
    ADD CONSTRAINT order_items_received_quantity_check CHECK (received_quantity BETWEEN 0 AND quantity);

-- p_items: [{ "id": <renglón>, "received": <total de unidades recibidas> }]
-- Recibe el total, no un incremento: repetir la misma llamada no cuenta doble.
-- Todo o nada: si un pedido ya no espera camisas, no se guarda ningún cambio.
-- Devuelve los pedidos que quedaron completos y pasaron a «Listo para entrega».
CREATE OR REPLACE FUNCTION public.set_items_received(p_items jsonb, p_changed_by uuid)
RETURNS TABLE (order_id uuid, customer_name text, customer_email text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_orders uuid[];
    v_expected integer;
    v_changed integer;
BEGIN
    SELECT count(DISTINCT x.id) INTO v_expected
    FROM jsonb_to_recordset(p_items) AS x(id uuid, received integer);

    SELECT array_agg(DISTINCT i.order_id) INTO v_orders
    FROM public.order_items i
    JOIN jsonb_to_recordset(p_items) AS x(id uuid, received integer) ON x.id = i.id;

    -- Dos personas marcando a la vez esperan turno
    PERFORM 1 FROM public.orders o WHERE o.id = ANY (v_orders) ORDER BY o.id FOR UPDATE;

    IF v_orders IS NULL OR EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.id = ANY (v_orders)
          AND (o.archived_at IS NOT NULL OR o.status::text NOT IN
              ('deposit_paid', 'payment_verified', 'processing', 'in_transit', 'shipped_to_hn', 'in_customs'))
    ) THEN
        RAISE EXCEPTION 'ORDER_NOT_WAITING';
    END IF;

    UPDATE public.order_items i
    SET received_quantity = x.received,
        received_at = CASE WHEN x.received > 0 THEN coalesce(i.received_at, now()) END
    FROM jsonb_to_recordset(p_items) AS x(id uuid, received integer)
    WHERE i.id = x.id;
    GET DIAGNOSTICS v_changed = ROW_COUNT;

    IF v_changed <> v_expected THEN
        RAISE EXCEPTION 'ITEM_NOT_FOUND';
    END IF;

    RETURN QUERY
    WITH complete AS (
        SELECT o.id, o.status AS old_status
        FROM public.orders o
        WHERE o.id = ANY (v_orders)
          AND NOT EXISTS (
              SELECT 1 FROM public.order_items i
              WHERE i.order_id = o.id AND i.received_quantity < i.quantity
          )
    ), moved AS (
        UPDATE public.orders o SET status = 'ready_for_delivery'
        FROM complete c WHERE o.id = c.id
        RETURNING o.id, o.customer_name, o.customer_email
    ), logged AS (
        INSERT INTO public.order_status_history (order_id, old_status, new_status, changed_by)
        SELECT c.id, c.old_status::text, 'ready_for_delivery', p_changed_by FROM complete c
    )
    SELECT m.id, m.customer_name, m.customer_email FROM moved m;
END;
$$;

REVOKE ALL ON FUNCTION public.set_items_received(jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_items_received(jsonb, uuid) TO service_role;

COMMIT;
