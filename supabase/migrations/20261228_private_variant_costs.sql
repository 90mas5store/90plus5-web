-- Costo de proveedor en una tabla solo para administradores (fase 1 de 2)
-- 90+5 Store
--
-- El costo es un dato interno: vive aparte del catálogo, con su propia política de acceso.
--
-- Orden: 1) esta migración  2) desplegar el código que usa product_variant_costs
--        3) 20261229_drop_public_costs.sql, que elimina las columnas antiguas.
-- Compatible con el código anterior: un trigger copia lo que este siga escribiendo.

BEGIN;

SET LOCAL lock_timeout = '5s';

-- 0. Requisito: admin_whitelist cerrada; si no, is_admin() no protege nada
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'admin_whitelist'
          AND permissive = 'PERMISSIVE'
          AND cmd IN ('INSERT', 'UPDATE', 'ALL')
          AND COALESCE(with_check, qual, '') NOT LIKE '%is_admin()%'
    ) THEN
        RAISE EXCEPTION 'admin_whitelist sigue abierta: aplica antes 20261226_lock_customer_data.sql';
    END IF;
END $$;

-- 1. Tabla 1 a 1 con la variante. Sin fila o con NULL = costo sin registrar.
CREATE TABLE public.product_variant_costs (
    variant_id uuid PRIMARY KEY REFERENCES public.product_variants(id) ON DELETE CASCADE,
    cost numeric
);

COMMENT ON TABLE public.product_variant_costs IS
    'Costo de proveedor por variante. Solo administradores: nunca mover a una tabla de lectura pública.';

ALTER TABLE public.product_variant_costs ENABLE ROW LEVEL SECURITY;

-- Los privilegios por defecto del proyecto conceden todo a anon y authenticated
REVOKE ALL ON TABLE public.product_variant_costs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_variant_costs TO authenticated;
GRANT ALL ON TABLE public.product_variant_costs TO service_role;

CREATE POLICY "Admins gestionan product_variant_costs"
    ON public.product_variant_costs FOR ALL TO authenticated
    USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));

-- 2. Transición: el código anterior sigue escribiendo product_variants.cost.
--    Se crea antes de copiar para no perder escrituras. Corre con los permisos de quien escribe.
CREATE FUNCTION public.sync_variant_cost() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.product_variant_costs (variant_id, cost)
    VALUES (NEW.id, NEW.cost)
    ON CONFLICT (variant_id) DO UPDATE SET cost = EXCLUDED.cost;
    RETURN NULL;
END;
$$;

CREATE TRIGGER sync_variant_cost
    AFTER INSERT OR UPDATE OF cost ON public.product_variants
    FOR EACH ROW EXECUTE FUNCTION public.sync_variant_cost();

-- 3. Copiar los costos actuales
INSERT INTO public.product_variant_costs (variant_id, cost)
SELECT id, cost FROM public.product_variants;

NOTIFY pgrst, 'reload schema';

COMMIT;
