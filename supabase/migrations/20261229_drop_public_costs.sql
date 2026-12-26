-- Elimina las columnas de costo antiguas (fase 2 de 2)
-- 90+5 Store
--
-- REQUIERE 20261228_private_variant_costs.sql y el código que usa product_variant_costs YA
-- desplegado: el código anterior lee y escribe product_variants.cost y dejaría de funcionar.
-- styles.cost no la usa el código; la tabla está vacía.

BEGIN;

SET LOCAL lock_timeout = '5s';

-- Sin escrituras entre la comprobación y el borrado
LOCK TABLE public.product_variants, public.styles IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
    IF to_regclass('public.product_variant_costs') IS NULL THEN
        RAISE EXCEPTION 'Falta la fase 1: aplica antes 20261228_private_variant_costs.sql';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.product_variants v
        LEFT JOIN public.product_variant_costs c ON c.variant_id = v.id
        WHERE v.cost IS NOT NULL AND c.variant_id IS NULL
    ) THEN
        RAISE EXCEPTION 'Hay variantes con costo sin copiar a product_variant_costs';
    END IF;

    IF EXISTS (SELECT 1 FROM public.styles WHERE cost <> 0) THEN
        RAISE EXCEPTION 'styles.cost tiene datos: muévelos a una tabla privada antes de borrarla';
    END IF;
END $$;

DROP TRIGGER sync_variant_cost ON public.product_variants;
DROP FUNCTION public.sync_variant_cost();

ALTER TABLE public.product_variants DROP COLUMN cost;
ALTER TABLE public.styles DROP COLUMN cost;

NOTIFY pgrst, 'reload schema';

COMMIT;
