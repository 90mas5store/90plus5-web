import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import {
    DEFAULT_BANK_ACCOUNTS,
    DEFAULT_PAYMENT_METHODS,
    BankAccountRecord,
    PaymentMethodRecord
} from './banks';
import { isPixelPayConfigured } from '@/lib/pixelpay/config';

/**
 * Obtiene las cuentas bancarias activas desde Supabase (Server-side only).
 */
export async function fetchBankAccounts(): Promise<BankAccountRecord[]> {
    try {
        let supabase: any;
        try {
            supabase = createAdminClient();
        } catch {
            supabase = await createClient();
        }

        const { data, error } = await supabase
            .from('bank_accounts')
            .select('*')
            .eq('activo', true)
            .order('orden', { ascending: true });

        if (error || !data || data.length === 0) {
            return DEFAULT_BANK_ACCOUNTS.filter(b => b.activo).sort((a, b) => (a.orden || 99) - (b.orden || 99));
        }

        return (data as BankAccountRecord[]).sort((a, b) => (a.orden || 99) - (b.orden || 99));
    } catch {
        return DEFAULT_BANK_ACCOUNTS.filter(b => b.activo).sort((a, b) => (a.orden || 99) - (b.orden || 99));
    }
}

/**
 * Obtiene las formas de pago desde Supabase (Server-side only).
 */
export async function fetchPaymentMethods(): Promise<PaymentMethodRecord[]> {
    try {
        let supabase: any;
        try {
            supabase = createAdminClient();
        } catch {
            supabase = await createClient();
        }

        const { data, error } = await supabase
            .from('payment_methods')
            .select('*')
            .order('sort_order', { ascending: true });

        if (error || !data || data.length === 0) {
            return DEFAULT_PAYMENT_METHODS.filter(p => p.active).sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
        }

        let methods = [...data] as PaymentMethodRecord[];
        methods = methods.filter(m => m.code !== 'paypal' && m.type !== 'paypal');

        const isN1coEnabled = process.env.NEXT_PUBLIC_ENABLE_N1CO === 'true';
        const isPixelPayEnabled = process.env.NEXT_PUBLIC_ENABLE_PIXELPAY === 'true';
        const isCardGatewayEnabled = isN1coEnabled || isPixelPayEnabled;

        if (!isCardGatewayEnabled) {
            methods = methods.filter(m => m.code !== 'tarjeta' && m.type !== 'tarjeta');
        } else {
            const cardIdx = methods.findIndex(p => p.code === 'tarjeta' || p.type === 'tarjeta');
            if (cardIdx === -1) {
                const defaultCard = DEFAULT_PAYMENT_METHODS.find(p => p.code === 'tarjeta');
                if (defaultCard) methods.push(defaultCard);
            } else {
                const existing = methods[cardIdx];
                methods[cardIdx] = {
                    ...existing,
                    name: existing.name.replace(/\s*\((?:PixelPay|n1co)\)/gi, '').trim() || 'Tarjeta de Crédito / Débito',
                };
            }
        }

        return methods
            .filter(p => p.active)
            .sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
    } catch {
        return DEFAULT_PAYMENT_METHODS.filter(p => p.active).sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
    }
}

/** Forma de pago "tarjeta" activa en el panel Admin y sin marcar como "Próximamente". */
async function isCardMethodActive(): Promise<boolean> {
    const methods = await fetchPaymentMethods();
    const cardMethod = methods.find(m => m.code === 'tarjeta' || m.type === 'tarjeta');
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
