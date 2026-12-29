import Link from 'next/link';
import { CARD } from '@/components/admin/surfaces';
import { formatDay } from '@/lib/accounting/period';
import { formatLempiras } from '@/lib/accounting/report';
import type { BankTotal, Debt } from '@/lib/accounting/types';
import { getStatusLabel } from '@/lib/config/orderStatus';
import { orderPath } from '@/lib/config/routes';

const FIGURE = 'mt-1 text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-white';

export default function CollectionsView({ debts, banks }: { debts: Debt[]; banks: BankTotal[] }) {
    const owed = debts.reduce((sum, debt) => sum + debt.owed, 0);
    const collected = banks.reduce((sum, bank) => sum + bank.amount, 0);

    return (
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-4 lg:grid-cols-2">
            <section className={CARD}>
                <h2 className="text-sm text-neutral-400">Hoy te deben, de todas las fechas</h2>
                <p className={FIGURE}>{formatLempiras(owed)}</p>
                {debts.length === 0 ? (
                    <p className="mt-2 text-sm text-neutral-400">Todos los pedidos están pagados.</p>
                ) : (
                    <ul className="mt-3 divide-y divide-white/[0.06] border-t border-white/[0.06]">
                        {debts.map((debt) => (
                            <li key={debt.orderId}>
                                <Link href={orderPath(debt.orderId)} className="flex min-h-16 items-center justify-between gap-3 py-2.5">
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-bold text-white">{debt.customer}</span>
                                        <span className="block text-xs text-neutral-400">
                                            {formatDay(debt.date)} · {getStatusLabel(debt.status)} · pagó {formatLempiras(debt.paid)}
                                        </span>
                                    </span>
                                    <span className="shrink-0 text-sm font-bold tabular-nums text-amber-300">{formatLempiras(debt.owed)}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className={CARD}>
                <h2 className="text-sm text-neutral-400">Entró en estas fechas</h2>
                <p className={FIGURE}>{formatLempiras(collected)}</p>
                {banks.length === 0 && <p className="mt-2 text-sm text-neutral-400">No hay pagos verificados.</p>}
                <ul className="mt-4 space-y-4">
                    {banks.map((bank) => (
                        <li key={bank.name}>
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                <span className="min-w-0 truncate font-bold text-white">{bank.name}</span>
                                <span className="shrink-0 font-bold tabular-nums text-white">{formatLempiras(bank.amount)}</span>
                            </div>
                            <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                                <div className="h-full rounded-full bg-white" style={{ width: `${collected > 0 ? (bank.amount / collected) * 100 : 0}%` }} />
                            </div>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
