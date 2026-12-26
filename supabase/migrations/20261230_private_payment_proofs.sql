-- Bucket privado para comprobantes de pago
-- 90+5 Store
--
-- Aplicar ANTES de desplegar el código que sube a este bucket.
-- Sin políticas en storage.objects a propósito: solo service_role sube y firma enlaces temporales.
-- Límite y formatos iguales a los de /api/payments/proof.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'payment-proofs',
    'payment-proofs',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
