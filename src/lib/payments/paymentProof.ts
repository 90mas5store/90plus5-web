import { parseStoragePublicUrl } from '@/lib/images/variants';

/** Bucket privado de comprobantes (ver 20261230_private_payment_proofs.sql). */
export const PAYMENT_PROOF_BUCKET = 'payment-proofs';

/** Vigencia del enlace temporal que recibe el admin. */
export const PAYMENT_PROOF_LINK_SECONDS = 60;

/** Dirección para mostrar un comprobante en el panel: exige sesión de administrador. */
export function getPaymentProofViewUrl(paymentId: string): string {
    return `/api/admin/payments/${encodeURIComponent(paymentId)}/proof`;
}

/**
 * Ubica el archivo a partir de `payments.proof_url`: la ruta dentro del bucket privado o,
 * en comprobantes anteriores, la URL pública de Storage.
 */
export function parsePaymentProofRef(proofUrl: string): { bucket: string; path: string } | null {
    const legacy = parseStoragePublicUrl(proofUrl);
    if (legacy) {
        return legacy.path.startsWith('payment-proofs/') ? { bucket: legacy.bucket, path: legacy.path } : null;
    }
    if (!proofUrl || proofUrl.includes('://')) return null;
    return { bucket: PAYMENT_PROOF_BUCKET, path: proofUrl };
}
