import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { fetchBankAccounts, isCardPaymentAvailable } from '@/lib/config/banks.server';
import OrderPaymentCenter from '@/components/pagar/OrderPaymentCenter';
import { buttonClass } from '@/lib/ui/button';
import { parseOrderCode } from '@/lib/orders/orderCode';
import { calcDeposit } from '@/lib/config/orderPolicy';
import { getOrderPolicy } from '@/lib/orderPolicySettings';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const VERIFIED_STATUSES = new Set(['verified', 'succeeded', 'completed']);

export default async function PagarPedidoPage({ params }: { params: Promise<{ orderId: string }> }) {
    const { orderId } = await params;
    const orderCode = parseOrderCode(decodeURIComponent(orderId || ''));

    if (!orderCode) {
        return (
            <div className="min-h-dvh bg-[#07080a] text-white flex items-center justify-center px-4 pt-24 pb-20">
                <div className="max-w-md w-full text-center space-y-4 p-6 rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08]">
                    <h1 className="text-xl font-black tracking-tight">Enlace de pedido inválido</h1>
                    <p className="text-xs sm:text-sm text-neutral-400">
                        Verificá el enlace o ingresá tu código en el rastreador para consultar tu saldo.
                    </p>
                    <Link
                        href="/rastreo"
                        className={buttonClass('primary')}
                    >
                        Ir al rastreo de pedidos
                    </Link>
                </div>
            </div>
        );
    }

    const supabase = createAdminClient();

    let query = supabase
        .from('orders')
        .select(`
            id,
            status,
            customer_name,
            total_amount,
            deposit_amount,
            order_items (
                quantity,
                products (name, teams(name)),
                sizes (label)
            ),
            payments:payments!payments_order_id_fkey (
                amount,
                status,
                proof_url
            )
        `);

    if (orderCode.kind === 'uuid') {
        query = query.eq('id', orderCode.id);
    } else {
        query = query.gte('id', orderCode.minId).lte('id', orderCode.maxId);
    }

    const [{ data: orders }, bankAccounts, cardPaymentEnabled] = await Promise.all([
        query.is('archived_at', null).limit(1),
        fetchBankAccounts(),
        isCardPaymentAvailable(),
    ]);

    const order = orders?.[0];

    if (!order) {
        return (
            <div className="min-h-dvh bg-[#07080a] text-white flex items-center justify-center px-4 pt-24 pb-20">
                <div className="max-w-md w-full text-center space-y-4 p-6 rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08]">
                    <h1 className="text-xl font-black tracking-tight">Pedido no encontrado</h1>
                    <p className="text-xs sm:text-sm text-neutral-400">
                        No encontramos un pedido asociado a ese identificador. Revisá tu correo de confirmación o consultá desde Rastreo.
                    </p>
                    <Link
                        href="/rastreo"
                        className={buttonClass('primary')}
                    >
                        Buscar en Rastreo
                    </Link>
                </div>
            </div>
        );
    }

    const payments = Array.isArray(order.payments) ? order.payments : [];
    const totalAmount = Number(order.total_amount) || 0;
    const depositAmount = Number(order.deposit_amount) || calcDeposit(totalAmount, await getOrderPolicy());
    const paidAmount = Math.round(
        payments
            .filter((p: { status?: string | null }) => p.status && VERIFIED_STATUSES.has(p.status))
            .reduce((sum: number, p: { amount?: number | null }) => sum + (Number(p.amount) || 0), 0) * 100
    ) / 100;
    const remainingBalance = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
    const pendingProofCount = payments.filter(
        (p: { status?: string | null; proof_url?: string | null }) => p.status === 'pending' && Boolean(p.proof_url)
    ).length;

    const itemsSummary = Array.isArray(order.order_items)
        ? order.order_items.map((item: Record<string, unknown>) => {
              const prod = item.products as { name?: string; teams?: { name?: string } | { name?: string }[] } | null;
              const teamRel = prod?.teams;
              const teamName = Array.isArray(teamRel) ? teamRel[0]?.name : teamRel?.name;
              const prodName = prod?.name || 'Artículo';
              const sizeLabel = (item.sizes as { label?: string } | null)?.label || null;
              return {
                  label: teamName ? `${teamName} — ${prodName}` : prodName,
                  size: sizeLabel,
                  quantity: Number(item.quantity) || 1,
              };
          })
        : [];

    const firstName = String(order.customer_name || '').trim().split(/\s+/)[0] || 'Cliente';
    const isCancelled = order.status === 'Cancelled' || order.status === 'cancelled';

    return (
        <OrderPaymentCenter
            orderId={order.id}
            orderNumber={order.id.slice(0, 8).toUpperCase()}
            firstName={firstName}
            isCancelled={isCancelled}
            initialTotal={totalAmount}
            initialDeposit={depositAmount}
            initialPaid={paidAmount}
            initialRemaining={remainingBalance}
            initialPendingProofCount={pendingProofCount}
            items={itemsSummary}
            bankAccounts={bankAccounts}
            n1coEnabled={cardPaymentEnabled}
        />
    );
}
