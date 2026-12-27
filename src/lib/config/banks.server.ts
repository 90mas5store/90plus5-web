import { createAdminClient } from '@/lib/supabase/admin';
import type { BankAccountRecord, PaymentMethodRecord } from './banks';
import type { PublicPaymentInfo } from './paymentCopy';
import { isPixelPayConfigured } from '@/lib/pixelpay/config';

/** Cuentas activas del admin. Si no se pueden leer devuelve una lista vacía: nunca una cuenta de respaldo. */
export async function fetchBankAccounts(): Promise<BankAccountRecord[]> {
    try {
        const { data, error } = await createAdminClient()
            .from('bank_accounts')
            .select('*')
            .eq('activo', true)
            .order('orden', { ascending: true });
        if (error) throw error;
        return (data ?? []) as BankAccountRecord[];
    } catch (error) {
        console.error('[banks] No se pudieron leer las cuentas:', error);
        return [];
    }
}

const isCardMethod = (method: PaymentMethodRecord) => method.code === 'tarjeta' || method.type === 'tarjeta';

/** Formas de pago activas del admin. La tarjeta exige además una pasarela habilitada en el entorno. */
export async function fetchPaymentMethods(): Promise<PaymentMethodRecord[]> {
    const isCardGatewayEnabled =
        process.env.NEXT_PUBLIC_ENABLE_N1CO === 'true' || process.env.NEXT_PUBLIC_ENABLE_PIXELPAY === 'true';
    try {
        const { data, error } = await createAdminClient()
            .from('payment_methods')
            .select('*')
            .order('sort_order', { ascending: true });
        if (error) throw error;
        return ((data ?? []) as PaymentMethodRecord[])
            .filter((m) => m.active && m.code !== 'paypal' && m.type !== 'paypal')
            .filter((m) => isCardGatewayEnabled || !isCardMethod(m));
    } catch (error) {
        console.error('[banks] No se pudieron leer las formas de pago:', error);
        return [];
    }
}

/** Forma de pago "tarjeta" activa en el panel Admin y sin marcar como "Próximamente". */
async function isCardMethodActive(): Promise<boolean> {
    const methods = await fetchPaymentMethods();
    const cardMethod = methods.find(isCardMethod);
    if (!cardMethod) return false;
    return Boolean(cardMethod.active && !cardMethod.is_coming_soon);
}

/**
 * Verifica si el pago con tarjeta (n1co) está habilitado tanto por configuración de entorno
 * como en el panel Admin (Settings > Formas de Pago: activo y no en "Próximamente").
 */
export async function isCardPaymentAvailable(): Promise<boolean> {
    return process.env.NEXT_PUBLIC_ENABLE_N1CO === 'true' && isCardMethodActive();
}

/**
 * Igual que `isCardPaymentAvailable`, para PixelPay: exige además credenciales propias configuradas.
 */
export async function isPixelPayPaymentAvailable(): Promise<boolean> {
    return process.env.NEXT_PUBLIC_ENABLE_PIXELPAY === 'true' && isPixelPayConfigured() && isCardMethodActive();
}

/** Pagos que se pueden anunciar al cliente: solo lo que está activo en el admin. */
export async function getPublicPaymentInfo(): Promise<PublicPaymentInfo> {
    const [accounts, n1co, pixelPay] = await Promise.all([
        fetchBankAccounts(),
        isCardPaymentAvailable(),
        isPixelPayPaymentAvailable(),
    ]);
    return {
        cardEnabled: n1co || pixelPay,
        banks: Array.from(new Set(accounts.map((account) => account.banco))),
    };
}
