import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { PendingShirt, ShirtGroup } from '@/lib/orders/pendingShirts';
import { daysLabel, shirtExtras } from './ShirtRow';

interface ReadyOrderGroupProps {
    group: ShirtGroup;
    /** Camisas del mismo pedido que todavía no llegan. */
    missing: number;
    busy: boolean;
    onUndo: (shirt: PendingShirt) => void;
}

/** Un pedido con camisas en mano: qué falta para entregarlo. */
export default function ReadyOrderGroup({ group, missing, busy, onUndo }: ReadyOrderGroupProps) {
    const [first] = group.shirts;
    const next = missing > 0
        ? `Falta${missing === 1 ? '' : 'n'} ${missing} por llegar`
        : first.balance > 0.01 ? `Cobrar saldo ${formatCurrency(first.balance)}` : 'Pagado, listo para enviar';

    return (
        <section aria-label={`Pedido ${first.orderRef}`} className="py-4 first:pt-0 last:pb-0">
            <Link href={`/admin/orders/${first.orderId}`} className="flex items-center gap-3 min-h-[44px] group">
                <span className="min-w-0 flex-1">
                    <span className="block text-sm sm:text-base font-extrabold text-white break-words">{first.customer}</span>
                    <span className="block text-xs text-neutral-400">
                        <span className={missing > 0 ? 'text-amber-400' : 'text-emerald-400'}>{next}</span>
                        {` · #${first.orderRef} · ${daysLabel(first.days)}`}
                    </span>
                </span>
                <ChevronRight className="w-4 h-4 text-neutral-500 group-hover:text-white shrink-0" aria-hidden />
            </Link>
            <ul className="mt-1 divide-y divide-white/[0.06]">
                {group.shirts.map((shirt) => (
                    <li key={shirt.key} className="flex items-center gap-3 min-h-[44px] py-1.5">
                        <span className="w-9 shrink-0 text-center text-sm font-black font-mono text-white">{shirt.size || '—'}</span>
                        <span className="min-w-0 flex-1 text-xs text-neutral-300 break-words">
                            {[shirt.team, shirt.model, shirt.version, shirtExtras(shirt)].filter(Boolean).join(' · ')}
                        </span>
                        {shirt.waitingOthers && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => onUndo(shirt)}
                                className="min-h-[44px] px-2 text-xs font-semibold text-neutral-400 hover:text-white shrink-0 disabled:opacity-50"
                            >
                                Deshacer
                            </button>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}
