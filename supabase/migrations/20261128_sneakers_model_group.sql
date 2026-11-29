-- Migración: Agrupación de Siluetas y Colores para Tenis (Productos Hermanos) + Tallas Canónicas de Calzado
-- 90+5 Store

-- 1. Columnas de agrupación de silueta y metadatos de color en products
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS model_group TEXT,
ADD COLUMN IF NOT EXISTS color_name TEXT,
ADD COLUMN IF NOT EXISTS color_hex TEXT;

-- 2. Índice parcial para consulta ultrarrápida de colores hermanos sin impactar camisetas
CREATE INDEX IF NOT EXISTS idx_products_model_group
ON public.products (model_group)
WHERE model_group IS NOT NULL;

COMMENT ON COLUMN public.products.model_group IS 'Identificador común de silueta para vincular distintos colores (ej. adidas-samba-og, nike-dunk-low)';
COMMENT ON COLUMN public.products.color_name IS 'Nombre comercial del color (ej. Blanco / Negro, Triple Black, Panda)';
COMMENT ON COLUMN public.products.color_hex IS 'Color hexadecimal representativo para indicadores visuales en catálogo (ej. #FFFFFF)';

-- 3. Semilla idempotente de tallas canónicas de calzado (escala US base 5 a 12 con medios puntos)
DO $$
DECLARE
    v_shoe_cat_id UUID;
    v_size RECORD;
BEGIN
    SELECT id INTO v_shoe_cat_id
    FROM public.categories
    WHERE slug ILIKE '%tenis%' OR name ILIKE '%tenis%' OR name ILIKE '%calzado%'
    ORDER BY order_index ASC NULLS LAST
    LIMIT 1;

    FOR v_size IN
        SELECT * FROM (VALUES
            ('5',    50),
            ('5.5',  51),
            ('6',    52),
            ('6.5',  53),
            ('7',    54),
            ('7.5',  55),
            ('8',    56),
            ('8.5',  57),
            ('9',    58),
            ('9.5',  59),
            ('10',   60),
            ('10.5', 61),
            ('11',   62),
            ('11.5', 63),
            ('12',   64),
            ('13',   65)
        ) AS t(label, sort_order)
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM public.sizes
            WHERE UPPER(BTRIM(label)) = v_size.label
              AND COALESCE(active, true) = true
        ) THEN
            INSERT INTO public.sizes (label, category_id, gender, sort_order, additional_cost, active)
            VALUES (v_size.label, v_shoe_cat_id, NULL, v_size.sort_order, 0, true);
        END IF;
    END LOOP;
END $$;
