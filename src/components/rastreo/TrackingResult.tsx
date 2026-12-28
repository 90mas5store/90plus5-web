import type { ReactNode } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import ProductImage from '@/components/ProductImage';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { calcDeposit } from '@/lib/config/orderPolicy';
import { buildOrderStages } from '@/lib/orders/customerStatus';
import { formatPrice } from '@/lib/products/price';
import { formatVersionLabel, isStandardVersion } from '@/lib/products/versionLabel';
import { buttonClass } from '@/lib/ui/button';
import { formatDate } from '@/lib/utils';
import { getWhatsappLink } from '@/lib/whatsapp';
import type { TrackingBilling, TrackingOrder, TrackingOrderItem } from './TrackingTypes';

const LINK = 'font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white';

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="mt-8 border-t border-white/[0.08] pt-6">
            <h2 className="text-lg font-black tracking-tight">{title}</h2>
            {children}
        </section>
    );
}

function Stages({ order }: { order: TrackingOrder }) {
    return (
        <ol className="mt-4">
            {buildOrderStages(order.status.progress, order.history).map(({ name, state, date }) => (
                <li key={name} aria-current={state === 'current' ? 'step' : undefined} className="group relative flex gap-3.5 pb-5 last:pb-0">
                    <span aria-hidden="true" className="absolute left-[9px] top-6 bottom-0 w-px bg-white/[0.12] group-last:hidden" />
                    <span aria-hidden="true" className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                        {state === 'done' && <Check className="h-4 w-4 text-emerald-400" strokeWidth={3} />}
                        {state === 'current' && <span className="h-3 w-3 rounded-full bg-primary" />}
                        {state === 'pending' && <span className="h-2 w-2 rounded-full bg-neutral-600" />}
                    </span>
                    <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4">
                        <span className={state === 'current' ? 'text-base font-extrabold text-white' : `text-sm font-semibold ${state === 'done' ? 'text-neutral-200' : 'text-neutral-400'}`}>
                            {name}
                            {state === 'done' && <span className="sr-only"> (listo)</span>}
                            {state === 'pending' && <span className="sr-only"> (falta)</span>}
                        </span>
                        {date && <span className="text-sm text-neutral-400">{formatDate(date, false)}</span>}
                    </span>
                </li>
            ))}
        </ol>
    );
}

function Items({ items }: { items: TrackingOrderItem[] }) {
    return (
        <ul className="mt-4 space-y-4">
            {items.map((item, index) => (
                <li key={index} className="flex items-center gap-3.5">
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-black">
                        <ProductImage src={item.image} alt="" width={64} height={72} className="h-full w-full object-contain" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold leading-snug text-white">{[item.team, item.product].filter(Boolean).join(' · ')}</p>
                        <p className="mt-0.5 text-sm text-neutral-400">
                            {[
                                isStandardVersion(item.version) ? null : formatVersionLabel(item.version),
                                item.size ? `Talla ${item.size}` : null,
                                item.personalization,
                                `x${item.quantity || 1}`,
                            ].filter(Boolean).join(' · ')}
                        </p>
                    </div>
                </li>
            ))}
        </ul>
    );
}

function Payments({ billing, dueNow, payHref }: { billing: TrackingBilling; dueNow: number; payHref: string }) {
    const rows = [
        { label: 'Total del pedido', value: billing.total },
        { label: 'Ya pagaste', value: billing.deposit_paid },
        { label: 'Te falta', value: billing.remaining },
    ];
    return (
        <>
            {dueNow > 0 && dueNow < billing.remaining && (
                <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                    Para encargarlo necesitamos tu anticipo de <strong className="text-white">L {formatPrice(dueNow)}</strong>. El resto lo pagás cuando llegue.
                </p>
            )}
            <dl className="mt-4 space-y-2 text-sm">
                {rows.map(({ label, value }) => (
                    <div key={label} className="flex justify-between gap-4 last:text-base">
                        <dt className="text-neutral-400">{label}</dt>
                        <dd className="font-bold tabular-nums text-white">L {formatPrice(value)}</dd>
                    </div>
                ))}
            </dl>
            {billing.remaining > 0 && (
                <Link href={payHref} className={buttonClass(dueNow > 0 ? 'primary' : 'secondary', 'md', 'mt-5 w-full sm:w-auto')}>
                    {dueNow > 0 ? `Pagar L ${formatPrice(dueNow)}` : 'Abonar al saldo'}
                </Link>
            )}
        </>
    );
}

/** Todo lo de un pedido, empezando por lo que el cliente tiene que hacer. */
export default function TrackingResult({ order }: { order: TrackingOrder }) {
    const policy = useOrderPolicy();
    const { status, billing } = order;
    const code = order.id.slice(0, 8).toUpperCase();
    const isCancelled = status.progress === 0;
    const isAwaitingDeposit = status.code === 'pending_payment_50';
    const isAwaitingBalance = status.code === 'pending_second_payment' || status.code === 'ready_for_delivery';

    const deposit = billing.deposit_amount || calcDeposit(billing.total, policy);
    const dueNow = isAwaitingBalance
        ? billing.remaining
        : isAwaitingDeposit
          ? Math.min(billing.remaining, Math.max(0, deposit - billing.deposit_paid))
          : 0;

    const payments = !isCancelled && (
        <Section title="Pagos">
            <Payments billing={billing} dueNow={dueNow} payHref={`/pagar/${order.id}`} />
        </Section>
    );

    return (
        <>
            <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                Pedido <strong className="font-mono text-white">{code}</strong>
                {order.customer_name && ` · ${order.customer_name}`} · {formatDate(order.date, false)} · {order.location}
            </p>
            {dueNow > 0 && payments}
            {!isCancelled && <Section title="En qué va"><Stages order={order} /></Section>}
            <Section title="Lo que pediste"><Items items={order.items} /></Section>
            {dueNow <= 0 && payments}
            <p className="mt-8 border-t border-white/[0.08] pt-5 text-sm text-neutral-400">
                ¿Dudas con este pedido?{' '}
                <a href={getWhatsappLink({ message: `¡Hola! Tengo una duda con mi pedido #${code}.` })} target="_blank" rel="noopener noreferrer" className={LINK}>
                    Escribinos por WhatsApp
                </a>
            </p>
        </>
    );
}
