-- Módulo de Comunicaciones y Difusiones por Correo (Resend)
-- 90+5 Store
--
-- Soporta dos flujos diferenciados:
--   1) transactional: avisos y seguimiento de pedidos activos (disculpas, actualizaciones de lote)
--   2) marketing: promociones, lanzamientos y difusiones con control de bajas (unsubscribe)

-- 1. Campañas / envíos registrados desde el admin
CREATE TABLE IF NOT EXISTS public.email_campaigns (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by text NOT NULL,
    campaign_type text NOT NULL CHECK (campaign_type IN ('transactional', 'marketing')),
    template_key text NOT NULL CHECK (template_key IN ('delay_apology', 'batch_update', 'promotion', 'custom')),
    audience_source text NOT NULL CHECK (audience_source IN ('orders', 'customers', 'manual', 'followup')),
    subject text NOT NULL,
    heading text NOT NULL,
    body text NOT NULL,
    cta_label text,
    cta_url text,
    banner_url text,
    coupon_code text,
    coupon_discount_pct integer,
    log_to_order_notes boolean NOT NULL DEFAULT true,
    parent_campaign_id uuid REFERENCES public.email_campaigns(id) ON DELETE SET NULL,
    total_recipients integer NOT NULL DEFAULT 0,
    sent_count integer NOT NULL DEFAULT 0,
    failed_count integer NOT NULL DEFAULT 0,
    skipped_unsubscribed integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_email_campaigns_created_at
    ON public.email_campaigns (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_campaigns_parent_id
    ON public.email_campaigns (parent_campaign_id)
    WHERE parent_campaign_id IS NOT NULL;

-- 2. Detalle por destinatario de cada campaña (permite re-contactar al mismo grupo)
CREATE TABLE IF NOT EXISTS public.email_campaign_recipients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id uuid NOT NULL REFERENCES public.email_campaigns(id) ON DELETE CASCADE,
    email text NOT NULL,
    customer_name text,
    order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
    status text NOT NULL CHECK (status IN ('sent', 'failed', 'skipped_unsubscribed')),
    resend_id text,
    error_message text,
    sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_campaign_recipients_campaign_id
    ON public.email_campaign_recipients (campaign_id);

CREATE INDEX IF NOT EXISTS idx_email_campaign_recipients_order_id
    ON public.email_campaign_recipients (order_id)
    WHERE order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_email_campaign_recipients_email
    ON public.email_campaign_recipients (lower(email));

CREATE INDEX IF NOT EXISTS idx_email_campaign_recipients_sent_at
    ON public.email_campaign_recipients (sent_at DESC);

-- 3. Lista de bajas de correos promocionales (no afecta correos transaccionales de pedidos)
CREATE TABLE IF NOT EXISTS public.email_unsubscribes (
    email text PRIMARY KEY,
    reason text,
    source_campaign_id uuid REFERENCES public.email_campaigns(id) ON DELETE SET NULL,
    unsubscribed_at timestamptz NOT NULL DEFAULT now()
);

-- Row Level Security: solo administradores vía cliente normal; el endpoint público de baja usa service role tras verificar token HMAC
ALTER TABLE public.email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_campaign_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_unsubscribes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'email_campaigns' AND policyname = 'Admins gestionan email_campaigns'
    ) THEN
        CREATE POLICY "Admins gestionan email_campaigns"
        ON public.email_campaigns FOR ALL
        TO authenticated
        USING (public.is_admin())
        WITH CHECK (public.is_admin());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'email_campaign_recipients' AND policyname = 'Admins gestionan email_campaign_recipients'
    ) THEN
        CREATE POLICY "Admins gestionan email_campaign_recipients"
        ON public.email_campaign_recipients FOR ALL
        TO authenticated
        USING (public.is_admin())
        WITH CHECK (public.is_admin());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'email_unsubscribes' AND policyname = 'Admins gestionan email_unsubscribes'
    ) THEN
        CREATE POLICY "Admins gestionan email_unsubscribes"
        ON public.email_unsubscribes FOR ALL
        TO authenticated
        USING (public.is_admin())
        WITH CHECK (public.is_admin());
    END IF;
END $$;

COMMENT ON TABLE public.email_campaigns IS 'Historial de comunicados y difusiones por correo enviadas desde el admin vía Resend';
COMMENT ON TABLE public.email_campaign_recipients IS 'Destinatarios y estado de entrega por campaña para trazabilidad y seguimiento de grupos';
COMMENT ON TABLE public.email_unsubscribes IS 'Correos dados de baja de difusiones promocionales (marketing)';
