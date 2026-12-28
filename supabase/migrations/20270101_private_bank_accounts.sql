-- Los números de cuenta dejan de leerse sin iniciar sesión
-- 90+5 Store
--
-- El sitio los lee siempre desde el servidor (service_role), así que se puede aplicar antes o después del despliegue.
-- La política de administradores no cambia.

DROP POLICY IF EXISTS "Lectura pública de bank_accounts" ON public.bank_accounts;
DROP POLICY IF EXISTS "Lectura pública de cuentas bancarias" ON public.bank_accounts;
