import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { fetchBankAccounts, isCardPaymentAvailable } from '@/lib/config/banks.server';
import OrderPaymentCenter from '@/components/pagar/OrderPaymentCenter';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const FULL_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_PREFIX_REGEX = /^[0-9a-f]{4,8}$/i;
const VERIFIED_STATUSES = new Set(['verified', 'succeeded', 'completed']);

export default async function PagarPedidoPage({ params }: { params: { orderId: string } }) {
    const rawId = decodeURIComponent(params.orderId || '').trim().replace(/^#/, '');
    const isFullUuid = FULL_UUID_REGEX.test(rawId);
    const cleanPrefix = rawId.toLowerCase().replace(/-/g, '').slice(0, 8);

    if (!isFullUuid && !HEX_PREFIX_REGEX.test(cleanPrefix)) {
        return (
            <main className="min-h-dvh bg-[#07080a] text-white flex items-center justify-center px-4 pt-24 pb-20">
                <div className="max-w-md w-full text-center space-y-4 p-6 rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08]">
                    <h1 className="text-xl font-black tracking-tight">Enlace de pedido inválido</h1>
                    <p className="text-xs sm:text-sm text-neutral-400">
                        Verifica el enlace o ingresa tu código en el rastreador para consultar tu saldo.
                    </p>
                    <Link
                        href="/rastreo"
                        className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white text-black font-extrabold text-xs sm:text-sm hover:bg-neutral-200 transition-all"
                    >
                        Ir al rastreo de pedidos
                    </Link>
                </div>
            </main>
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

    if (isFullUuid) {
        query = query.eq('id', rawId.toLowerCase());
    } else {
        const paddedMin = cleanPrefix.padEnd(8, '0');
        const paddedMax = cleanPrefix.padEnd(8, 'f');
        query = query
            .gte('id', `${paddedMin}-0000-0000-0000-000000000000`)
            .lte('id', `${paddedMax}-ffff-ffff-ffff-ffffffffffff`);
    }

    const [{ data: orders }, bankAccounts, cardPaymentEnabled] = await Promise.all([
        query.limit(1),
        fetchBankAccounts(),
        isCardPaymentAvailable(),
    ]);

    const order = orders?.[0];

    if (!order) {
        return (
            <main className="min-h-dvh bg-[#07080a] text-white flex items-center justify-center px-4 pt-24 pb-20">
                <div className="max-w-md w-full text-center space-y-4 p-6 rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08]">
                    <h1 className="text-xl font-black tracking-tight">Pedido no encontrado</h1>
                    <p className="text-xs sm:text-sm text-neutral-400">
                        No encontramos un pedido asociado a ese identificador. Revisa tu correo de confirmación o consulta desde Rastreo.
                    </p>
                    <Link
                        href="/rastreo"
                        className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white text-black font-extrabold text-xs sm:text-sm hover:bg-neutral-200 transition-all"
                    >
                        Buscar en Rastreo
                    </Link>
                </div>
            </main>
        );
    }

    const payments = Array.isArray(order.payments) ? order.payments : [];
    const totalAmount = Number(order.total_amount) || 0;
    const depositAmount = Number(order.deposit_amount) || Math.round((totalAmount / 2) * 100) / 100;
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
