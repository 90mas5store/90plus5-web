-- Seguridad del panel: dos pasos, pedidos archivados y registro que no se puede alterar
-- 90+5 Store
--
-- Aplicar ANTES de desplegar el código que la acompaña: las consultas de pedidos leen `archived_at`.
-- La versión anterior del sitio sigue funcionando igual con esta migración aplicada.

BEGIN;

-- 1. Los pedidos se archivan en vez de borrarse
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS archived_at timestamptz,
    ADD COLUMN IF NOT EXISTS archived_by text;

-- Un pedido pagado por completo (estado antiguo) sigue sin poder modificarse, salvo para archivarlo o restaurarlo
CREATE OR REPLACE FUNCTION public.prevent_update_if_paid_full()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF OLD.status = 'paid_full'
        AND (to_jsonb(NEW) - 'archived_at' - 'archived_by') IS DISTINCT FROM (to_jsonb(OLD) - 'archived_at' - 'archived_by')
    THEN
        RAISE EXCEPTION 'Cannot modify a paid order';
    END IF;
    RETURN NEW;
END;
$$;

-- 2. Quien activó la verificación en dos pasos no es admin hasta poner su código (aal2).
--    Todas las políticas y las rutas del panel pasan por is_admin(), así que la regla vale también para la API directa.
--    Sin dispositivos verificados, todo sigue igual.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RETURN EXISTS (SELECT 1 FROM public.admin_whitelist WHERE id = auth.uid())
        AND (
            coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
            OR NOT EXISTS (
                SELECT 1 FROM auth.mfa_factors
                WHERE user_id = auth.uid() AND status = 'verified'
            )
        );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_admin_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT role FROM public.admin_whitelist
    WHERE id = auth.uid() AND public.is_admin();
$$;

-- 3. Pedidos, pagos, cuentas y registros solo se escriben desde el servidor (service_role), que deja constancia.
--    El panel los sigue leyendo con la sesión del admin.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE
    public.orders,
    public.order_items,
    public.payments,
    public.order_status_history,
    public.bank_accounts,
    public.payment_methods,
    public.admin_logs
FROM anon, authenticated;

-- Las altas de administradores ya iban solo por el servidor; se quita el privilegio que sobraba
REVOKE INSERT, UPDATE, TRUNCATE ON TABLE public.admin_whitelist FROM anon, authenticated;

COMMIT;
