-- Cierra el acceso público a datos de clientes
-- 90+5 Store
--
-- La clave anónima es pública: toda política con USING (true) equivale a publicar la tabla.
-- El servidor usa service_role (createAdminClient) y no pasa por RLS; el panel lee con la
-- sesión del admin y conserva el acceso mediante is_admin().
--
-- No hay política de "dueño del pedido": los pedidos son de invitado (customer_id NULL) y el
-- cliente los consulta por /api/orders/track y /pagar/{id}, que se resuelven en el servidor.

BEGIN;

-- 1. admin_whitelist: cualquier usuario registrado podía insertarse como admin, lo que anulaba
--    todas las políticas basadas en is_admin(). Las altas van solo por /api/admin/invite.
DROP POLICY IF EXISTS "Safe Insert Admins" ON public.admin_whitelist;
DROP POLICY IF EXISTS "Safe Delete Admins" ON public.admin_whitelist;
DROP POLICY IF EXISTS "Safe View Admins" ON public.admin_whitelist;
DROP POLICY IF EXISTS "Admins ven admin_whitelist" ON public.admin_whitelist;
DROP POLICY IF EXISTS "Super admins eliminan de admin_whitelist" ON public.admin_whitelist;

CREATE POLICY "Admins ven admin_whitelist"
    ON public.admin_whitelist FOR SELECT TO authenticated
    USING (public.is_admin());

CREATE POLICY "Super admins eliminan de admin_whitelist"
    ON public.admin_whitelist FOR DELETE TO authenticated
    USING (public.is_admin() AND public.get_my_admin_role() = 'super_admin');

ALTER FUNCTION public.is_admin() SET search_path = '';

-- 2. orders / order_items / payments / order_status_history: queda solo "Admin Full Access ..."
DROP POLICY IF EXISTS "Allow anonymous read own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow anonymous insert orders" ON public.orders;
DROP POLICY IF EXISTS "Public Insert Orders" ON public.orders;
DROP POLICY IF EXISTS "Admin ver todas orders" ON public.orders;
DROP POLICY IF EXISTS "Admin editar orders" ON public.orders;

DROP POLICY IF EXISTS "Allow anonymous read order_items" ON public.order_items;
DROP POLICY IF EXISTS "Allow anonymous insert order_items" ON public.order_items;
DROP POLICY IF EXISTS "Public Insert Order Items" ON public.order_items;
DROP POLICY IF EXISTS "Admin ver order_items" ON public.order_items;

DROP POLICY IF EXISTS "Allow anonymous read payments" ON public.payments;
DROP POLICY IF EXISTS "Allow anonymous insert payments" ON public.payments;
DROP POLICY IF EXISTS "Public Insert Payments" ON public.payments;
DROP POLICY IF EXISTS "Admin ver payments" ON public.payments;

DROP POLICY IF EXISTS "Public read history" ON public.order_status_history;
DROP POLICY IF EXISTS "admin read history" ON public.order_status_history;
DROP POLICY IF EXISTS "admin insert history" ON public.order_status_history;

-- 3. order_notes y discount_code_usage (correos de clientes): de "cualquier sesión" a admin
DROP POLICY IF EXISTS "admin all order_notes" ON public.order_notes;
DROP POLICY IF EXISTS "Admins gestionan order_notes" ON public.order_notes;
CREATE POLICY "Admins gestionan order_notes"
    ON public.order_notes FOR ALL TO authenticated
    USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Authenticated can read discount_code_usage" ON public.discount_code_usage;
DROP POLICY IF EXISTS "Authenticated can insert discount_code_usage" ON public.discount_code_usage;
DROP POLICY IF EXISTS "Admins ven discount_code_usage" ON public.discount_code_usage;
CREATE POLICY "Admins ven discount_code_usage"
    ON public.discount_code_usage FOR SELECT TO authenticated
    USING (public.is_admin());

-- 4. analytics_events: solo se cierra la lectura
DROP POLICY IF EXISTS "Solo administradores y service_role pueden leer analiticas" ON public.analytics_events;
DROP POLICY IF EXISTS "Admins leen analytics_events" ON public.analytics_events;
CREATE POLICY "Admins leen analytics_events"
    ON public.analytics_events FOR SELECT TO authenticated
    USING (public.is_admin());

-- 5. Segunda barrera: sin privilegios de tabla, una política abierta por error no expone nada
REVOKE ALL ON TABLE
    public.admin_whitelist,
    public.customers,
    public.discount_code_usage,
    public.order_items,
    public.order_notes,
    public.order_status_history,
    public.orders,
    public.payment_proofs,
    public.payments
FROM anon;

-- 6. Funciones SECURITY DEFINER que saltaban RLS desde /rest/v1/rpc con la clave pública
REVOKE EXECUTE ON FUNCTION
    public.create_order_atomic(jsonb, jsonb, jsonb, uuid, numeric, text),
    public.get_order_stats()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.create_order_atomic(jsonb, jsonb, jsonb, uuid, numeric, text),
    public.get_order_stats()
TO service_role;

-- 7. Comprobantes de pago: viven en el bucket público "products" y cualquiera podía listarlos.
--    La URL directa de cada archivo sigue funcionando (el panel la usa); el listado, solo admins.
DROP POLICY IF EXISTS "Public Access Products Images" ON storage.objects;
CREATE POLICY "Public Access Products Images"
    ON storage.objects FOR SELECT TO public
    USING (
        bucket_id = 'products'
        AND (name NOT LIKE 'payment-proofs/%' OR public.is_admin())
    );

COMMIT;
