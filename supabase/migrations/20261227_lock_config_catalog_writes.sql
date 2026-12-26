-- Limita a administradores la escritura de configuración, catálogo e imágenes
-- 90+5 Store
--
-- REQUIERE 20261226_lock_customer_data.sql: mientras admin_whitelist acepte altas de
-- cualquier usuario registrado, is_admin() no protege nada. El paso 0 lo comprueba y aborta.
--
-- La lectura pública de la tienda no cambia. El panel escribe con la sesión del admin
-- (is_admin) y el servidor con service_role, que no pasa por RLS.

BEGIN;

-- No dejar la tienda en espera si otra transacción tiene tomada alguna tabla
SET LOCAL lock_timeout = '5s';

-- 0. Requisito: admin_whitelist cerrada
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

-- 1. Configuración y catálogo: se retira toda política de escritura y queda una sola, de admin.
--    Las políticas SELECT (lectura pública) no se tocan.
DO $$
DECLARE
    v_table text;
    v_policy text;
BEGIN
    FOREACH v_table IN ARRAY ARRAY[
        -- Pagos y ajustes: escribibles hasta ahora con la clave pública
        'bank_accounts', 'payment_methods', 'store_settings',
        -- Catálogo y promociones: escribibles por cualquier usuario registrado
        'banners', 'brands', 'discount_codes', 'patches', 'players',
        'product_images', 'product_leagues', 'product_patches', 'product_players',
        'product_variants', 'products', 'sizes', 'special_banner_products',
        'special_banners', 'styles', 'variant_sizes'
    ] LOOP
        FOR v_policy IN
            SELECT policyname FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_table AND cmd <> 'SELECT'
        LOOP
            EXECUTE format('DROP POLICY %I ON public.%I', v_policy, v_table);
        END LOOP;

        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR ALL TO authenticated '
            'USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()))',
            'Admins gestionan ' || v_table, v_table
        );

        -- Segunda barrera: la clave pública nunca escribe aquí
        EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.%I FROM anon', v_table);
    END LOOP;
END $$;

-- 2. discount_codes: el listado de códigos solo lo ve el admin; el checkout los valida en el servidor
DROP POLICY IF EXISTS "Authenticated can read discount_codes" ON public.discount_codes;
REVOKE ALL ON TABLE public.discount_codes FROM anon;

-- 3. admin_logs: el admin lee y agrega; nadie edita ni borra con sesión
DROP POLICY IF EXISTS "Admins read logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Admins insert logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Admins leen admin_logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Admins agregan admin_logs" ON public.admin_logs;

CREATE POLICY "Admins leen admin_logs"
    ON public.admin_logs FOR SELECT TO authenticated
    USING ((SELECT public.is_admin()));

CREATE POLICY "Admins agregan admin_logs"
    ON public.admin_logs FOR INSERT TO authenticated
    WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON TABLE public.admin_logs FROM anon;

-- 4. Storage, bucket "products": subir, reemplazar y borrar solo admins.
--    Los comprobantes de clientes y las variantes WebP los sube el servidor (service_role).
DROP POLICY IF EXISTS "Admin Insert Images" ON storage.objects;
DROP POLICY IF EXISTS "Admin Update Images" ON storage.objects;
DROP POLICY IF EXISTS "Admin Delete Images" ON storage.objects;

CREATE POLICY "Admin Insert Images"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'products' AND (SELECT public.is_admin()));

CREATE POLICY "Admin Update Images"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'products' AND (SELECT public.is_admin()))
    WITH CHECK (bucket_id = 'products' AND (SELECT public.is_admin()));

CREATE POLICY "Admin Delete Images"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'products' AND (SELECT public.is_admin()));

COMMIT;
