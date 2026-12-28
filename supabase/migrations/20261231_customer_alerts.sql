-- Avisos por correo que el cliente pide: carrito pendiente, próximo cierre y modelos nuevos
-- 90+5 Store
--
-- La tienda funciona sin estas tablas; mientras no existan, el admin no deja encender los avisos.
-- Las rutas públicas y la tarea diaria usan service_role. Sin políticas para clientes a propósito.

-- 1. Avisos confirmados desde el correo del cliente (nunca se guarda uno sin confirmar)
CREATE TABLE IF NOT EXISTS public.customer_subscriptions (
    email text NOT NULL CHECK (email = lower(email)),
    topic text NOT NULL CHECK (topic IN ('closing', 'team')),
    team_slug text NOT NULL DEFAULT '',
    confirmed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (email, topic, team_slug),
    CHECK ((topic = 'team') = (team_slug <> ''))
);

-- 2. Carritos guardados con permiso en el checkout. Solo ids y dorsal: precio y nombre salen del catálogo
CREATE TABLE IF NOT EXISTS public.saved_carts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (email = lower(email)),
    items jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now(),
    reminded_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_saved_carts_saved_at ON public.saved_carts (saved_at);

-- 3. Lo ya enviado. La clave impide repetir un aviso aunque la tarea diaria corra dos veces
CREATE TABLE IF NOT EXISTS public.notification_log (
    kind text NOT NULL CHECK (kind IN ('cart', 'closing', 'team')),
    email text NOT NULL,
    ref text NOT NULL,
    sent_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (kind, email, ref)
);

CREATE INDEX IF NOT EXISTS idx_notification_log_sent_at ON public.notification_log (sent_at DESC);

ALTER TABLE public.customer_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.customer_subscriptions, public.saved_carts, public.notification_log FROM anon, authenticated;
GRANT ALL ON public.customer_subscriptions, public.saved_carts, public.notification_log TO service_role;
