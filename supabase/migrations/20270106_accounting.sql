-- Contabilidad: gastos, costo de entrega y costo de cada camisa el día en que se vendió
-- 90+5 Store
--
-- Aplicar ANTES de desplegar el código que la acompaña: Contabilidad lee `expenses` y `admin_settings`.
-- La versión anterior del sitio sigue funcionando igual con esta migración aplicada.

BEGIN;

-- 1. Gastos que no son de un pedido
CREATE TABLE IF NOT EXISTS public.expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    spent_on date NOT NULL,
    category text NOT NULL CHECK (length(category) BETWEEN 1 AND 40),
    amount numeric(10, 2) NOT NULL CHECK (amount > 0),
    note text CHECK (length(note) <= 200),
    created_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS expenses_spent_on_idx ON public.expenses (spent_on);

-- 2. Ajustes internos. `store_settings` no sirve para esto: la tienda la lee sin iniciar sesión
CREATE TABLE IF NOT EXISTS public.admin_settings (
    key text PRIMARY KEY,
    value jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Los administradores leen; solo el servidor escribe, para que quede en el registro de actividad
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.expenses, public.admin_settings FROM anon, authenticated;
GRANT SELECT ON public.expenses, public.admin_settings TO authenticated;
GRANT ALL ON public.expenses, public.admin_settings TO service_role;

DROP POLICY IF EXISTS "Admins leen expenses" ON public.expenses;
CREATE POLICY "Admins leen expenses" ON public.expenses FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
DROP POLICY IF EXISTS "Admins leen admin_settings" ON public.admin_settings;
CREATE POLICY "Admins leen admin_settings" ON public.admin_settings FOR SELECT TO authenticated USING ((SELECT public.is_admin()));

-- 3. Cada venta guarda lo que costaba la camisa ese día: cambiar el costo después no mueve las cuentas pasadas
CREATE OR REPLACE FUNCTION public.freeze_order_item_cost()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NEW.unit_cost IS NULL AND NEW.variant_id IS NOT NULL THEN
        SELECT c.cost INTO NEW.unit_cost FROM public.product_variant_costs c WHERE c.variant_id = NEW.variant_id;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS freeze_order_item_cost ON public.order_items;
CREATE TRIGGER freeze_order_item_cost
    BEFORE INSERT OR UPDATE OF unit_cost, variant_id ON public.order_items
    FOR EACH ROW EXECUTE FUNCTION public.freeze_order_item_cost();

-- Si la camisa se vendió sin costo, lo toma la primera vez que alguien lo pone
CREATE OR REPLACE FUNCTION public.fill_missing_order_item_costs()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE public.order_items i SET unit_cost = NEW.cost WHERE i.variant_id = NEW.variant_id AND i.unit_cost IS NULL;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS fill_missing_order_item_costs ON public.product_variant_costs;
CREATE TRIGGER fill_missing_order_item_costs
    AFTER INSERT OR UPDATE OF cost ON public.product_variant_costs
    FOR EACH ROW WHEN (NEW.cost IS NOT NULL) EXECUTE FUNCTION public.fill_missing_order_item_costs();

REVOKE ALL ON FUNCTION public.freeze_order_item_cost(), public.fill_missing_order_item_costs() FROM PUBLIC, anon, authenticated;

-- 4. Ventas anteriores: el costo de ese día no se guardó, así que quedan con el de hoy
UPDATE public.order_items i SET unit_cost = c.cost
FROM public.product_variant_costs c
WHERE c.variant_id = i.variant_id AND i.unit_cost IS NULL AND c.cost IS NOT NULL;

COMMIT;
