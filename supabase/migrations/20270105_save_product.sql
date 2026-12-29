-- Guardar un producto completo de una sola vez: datos, versiones, costos, tallas, fotos, ligas, parches y jugadores
-- 90+5 Store
--
-- Aplicar ANTES de desplegar el código que la acompaña: crear, editar y duplicar productos usan esta función.
-- Solo agrega una función: la versión anterior del sitio sigue funcionando igual con esta migración aplicada.

BEGIN;

-- p_id nulo crea el producto; con id lo actualiza.
-- p_variants: [{ "id": <uuid o null>, "version", "price", "cost", "active", "original_price", "active_original_price", "size_ids": [] }]
-- p_players:  [{ "id": <uuid>, "sort_order": <dorsal> }]
-- Todo o nada: si algo falla no se guarda ningún cambio.
-- Una versión que ya no viene en la lista se borra; si alguien la compró, se oculta para no romper su pedido.
CREATE OR REPLACE FUNCTION public.save_product(
    p_id uuid,
    p_product jsonb,
    p_variants jsonb,
    p_league_ids uuid[],
    p_patch_ids uuid[],
    p_images text[],
    p_players jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
-- Con «public»: el disparador que arma el texto de búsqueda del producto lee «teams» sin decir el esquema
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id uuid := p_id;
    v_variant jsonb;
    v_variant_id uuid;
    v_kept uuid[] := '{}';
    v_sizes uuid[];
    v_hidden integer := 0;
    p record;
BEGIN
    SELECT * INTO p FROM jsonb_to_record(p_product) AS x(
        name text, description text, slug text, image_url text, team_id uuid, league_id uuid, category_id uuid,
        brand_id uuid, gender text, active boolean, featured boolean, allows_customization boolean, sort_order integer,
        season text, model_group text, color_name text, color_hex text
    );

    IF v_id IS NULL THEN
        -- Las llaves se escriben siempre: sus columnas tienen un valor aleatorio por defecto
        INSERT INTO public.products (name, description, slug, image_url, team_id, league_id, category_id, brand_id, gender,
            active, featured, allows_customization, sort_order, season, model_group, color_name, color_hex)
        VALUES (p.name, p.description, p.slug, p.image_url, p.team_id, p.league_id, p.category_id, p.brand_id, p.gender,
            p.active, p.featured, p.allows_customization, p.sort_order, p.season, p.model_group, p.color_name, p.color_hex)
        RETURNING id INTO v_id;
    ELSE
        -- Dos personas guardando el mismo producto esperan turno
        PERFORM 1 FROM public.products t WHERE t.id = v_id AND t.deleted_at IS NULL FOR UPDATE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'PRODUCT_NOT_FOUND';
        END IF;

        UPDATE public.products t SET
            name = p.name, description = p.description, slug = p.slug, image_url = p.image_url, team_id = p.team_id,
            league_id = p.league_id, category_id = p.category_id, brand_id = p.brand_id, gender = p.gender,
            active = p.active, featured = p.featured, allows_customization = p.allows_customization,
            sort_order = p.sort_order, season = p.season, model_group = p.model_group,
            color_name = p.color_name, color_hex = p.color_hex
        WHERE t.id = v_id;
    END IF;

    FOR v_variant IN SELECT value FROM jsonb_array_elements(p_variants) LOOP
        v_variant_id := (v_variant ->> 'id')::uuid;

        IF v_variant_id IS NULL THEN
            INSERT INTO public.product_variants (product_id, version, price, active, original_price, active_original_price)
            VALUES (
                v_id, (v_variant ->> 'version')::public."Type_Product", (v_variant ->> 'price')::numeric,
                (v_variant ->> 'active')::boolean, (v_variant ->> 'original_price')::smallint,
                (v_variant ->> 'active_original_price')::boolean
            )
            RETURNING id INTO v_variant_id;
        ELSE
            UPDATE public.product_variants v SET
                version = (v_variant ->> 'version')::public."Type_Product",
                price = (v_variant ->> 'price')::numeric,
                active = (v_variant ->> 'active')::boolean,
                original_price = (v_variant ->> 'original_price')::smallint,
                active_original_price = (v_variant ->> 'active_original_price')::boolean
            WHERE v.id = v_variant_id AND v.product_id = v_id;
            IF NOT FOUND THEN
                RAISE EXCEPTION 'VARIANT_NOT_FOUND';
            END IF;
        END IF;

        v_kept := v_kept || v_variant_id;

        INSERT INTO public.product_variant_costs (variant_id, cost)
        VALUES (v_variant_id, (v_variant ->> 'cost')::numeric)
        ON CONFLICT (variant_id) DO UPDATE SET cost = EXCLUDED.cost;

        SELECT coalesce(array_agg(DISTINCT s.value::uuid), '{}') INTO v_sizes
        FROM jsonb_array_elements_text(v_variant -> 'size_ids') AS s(value);

        DELETE FROM public.variant_sizes vs WHERE vs.variant_id = v_variant_id AND NOT (vs.size_id = ANY (v_sizes));
        UPDATE public.variant_sizes vs SET active = true WHERE vs.variant_id = v_variant_id AND vs.active IS NOT TRUE;
        INSERT INTO public.variant_sizes (variant_id, size_id, active)
        SELECT v_variant_id, s.id, true FROM unnest(v_sizes) AS s(id)
        WHERE NOT EXISTS (SELECT 1 FROM public.variant_sizes vs WHERE vs.variant_id = v_variant_id AND vs.size_id = s.id);
    END LOOP;

    UPDATE public.product_variants v SET active = false
    WHERE v.product_id = v_id AND NOT (v.id = ANY (v_kept))
      AND EXISTS (SELECT 1 FROM public.order_items i WHERE i.variant_id = v.id);
    GET DIAGNOSTICS v_hidden = ROW_COUNT;

    DELETE FROM public.product_variants v
    WHERE v.product_id = v_id AND NOT (v.id = ANY (v_kept))
      AND NOT EXISTS (SELECT 1 FROM public.order_items i WHERE i.variant_id = v.id);

    DELETE FROM public.product_leagues t WHERE t.product_id = v_id;
    INSERT INTO public.product_leagues (product_id, league_id) SELECT DISTINCT v_id, x FROM unnest(p_league_ids) AS x;

    DELETE FROM public.product_patches t WHERE t.product_id = v_id;
    INSERT INTO public.product_patches (product_id, patch_id) SELECT DISTINCT v_id, x FROM unnest(p_patch_ids) AS x;

    DELETE FROM public.product_images t WHERE t.product_id = v_id;
    INSERT INTO public.product_images (product_id, image_url, sort_order)
    SELECT v_id, x.url, (x.position - 1)::integer FROM unnest(p_images) WITH ORDINALITY AS x(url, position);

    DELETE FROM public.product_players t WHERE t.product_id = v_id;
    INSERT INTO public.product_players (product_id, player_id, sort_order)
    SELECT v_id, x.id, coalesce(x.sort_order, 0) FROM jsonb_to_recordset(p_players) AS x(id uuid, sort_order integer);

    RETURN jsonb_build_object('id', v_id, 'hidden_variants', v_hidden);
END;
$$;

REVOKE ALL ON FUNCTION public.save_product(uuid, jsonb, jsonb, uuid[], uuid[], text[], jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_product(uuid, jsonb, jsonb, uuid[], uuid[], text[], jsonb) TO service_role;

COMMIT;
