import Link from 'next/link';
import { Check, ChevronRight } from 'lucide-react';
import type { PendingShirt } from '@/lib/orders/pendingShirts';

/** Lo que distingue a una camisa de otra del mismo modelo: dorsal y parche. */
export function shirtExtras(shirt: PendingShirt): string {
    return [[shirt.printName, shirt.printNumber].filter(Boolean).join(' '), shirt.patch && `Parche ${shirt.patch}`].filter(Boolean).join(' · ');
}

export const daysLabel = (days: number) => (days === 0 ? 'hoy' : days === 1 ? '1 día' : `${days} días`);

interface ShirtRowProps {
    shirt: PendingShirt;
    selected: boolean;
    onToggle: () => void;
}

/** Una camisa que se puede marcar: toda la fila es el control. */
export default function ShirtRow({ shirt, selected, onToggle }: ShirtRowProps) {
    const extras = shirtExtras(shirt);
    return (
        <li className="flex items-stretch">
            <button
                type="button"
                role="checkbox"
                aria-checked={selected}
                onClick={onToggle}
                className="flex-1 min-w-0 min-h-[56px] flex items-center gap-3 py-2 text-left rounded-xl hover:bg-white/[0.03] active:bg-white/[0.06] transition-colors"
            >
                <span
                    className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        selected ? 'bg-white border-white text-black' : 'border-white/25 text-transparent'
                    }`}
                >
                    <Check className="w-4 h-4" strokeWidth={3} aria-hidden />
                </span>
                <span className="w-9 shrink-0 text-center text-base font-black font-mono text-white">{shirt.size || '—'}</span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-white break-words">{shirt.customer}</span>
                    <span className="block text-xs text-neutral-400 break-words">
                        {[extras || 'Sin dorsal', `#${shirt.orderRef}`, daysLabel(shirt.days)].join(' · ')}
                    </span>
                </span>
            </button>
            <Link
                href={`/admin/orders/${shirt.orderId}`}
                aria-label={`Ver pedido ${shirt.orderRef}`}
                className="w-11 flex items-center justify-center text-neutral-500 hover:text-white shrink-0"
            >
                <ChevronRight className="w-4 h-4" aria-hidden />
            </Link>
        </li>
    );
}
