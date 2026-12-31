import { redirect } from 'next/navigation';
import OrderConfirmation from '@/components/checkout/OrderConfirmation';
import { fetchBankAccounts } from '@/lib/config/banks.server';
import { INFO_ROUTES } from '@/lib/config/routes';
import { findOrderId } from '@/lib/orders/findOrder';
import { parseOrderCode } from '@/lib/orders/orderCode';

export const dynamic = 'force-dynamic';

/** Solo confirma pedidos que existen: sin uno, no hay nada que celebrar ni cuentas que mostrar. */
export default async function CheckoutDonePage({
    searchParams,
}: {
    searchParams: Promise<{ orderId?: string; metodo?: string; status?: string }>;
}) {
    const query = await searchParams;
    const code = typeof query.orderId === 'string' ? parseOrderCode(query.orderId) : null;
    const orderId = code && (await findOrderId(code));
    if (!orderId) redirect(INFO_ROUTES.orders);

    return (
        <OrderConfirmation
            orderNumber={orderId.slice(0, 8).toUpperCase()}
            orderId={orderId}
            returnedPaid={query.metodo === 'tarjeta' && query.status === 'success'}
            bankAccounts={await fetchBankAccounts()}
        />
    );
}
