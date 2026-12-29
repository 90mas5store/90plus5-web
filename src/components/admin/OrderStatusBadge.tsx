import { getStatusLabel } from '@/lib/config/orderStatus';

const TONES = {
    pay: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    active: 'bg-white/[0.06] text-neutral-200 border-white/10',
    act: 'bg-primary/10 text-red-300 border-primary/30',
    done: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    cancelled: 'bg-white/[0.03] text-neutral-400 border-white/[0.06]',
};

/** El color dice qué hace falta, no la etapa: ámbar, un pago; rojo, entregar; verde, terminado. */
function toneOf(status: string): keyof typeof TONES {
    switch (status.toLowerCase()) {
        case 'pending_payment_50':
        case 'pending_second_payment':
            return 'pay';
        case 'ready_for_delivery':
            return 'act';
        case 'completed':
        case 'paid_full':
            return 'done';
        case 'cancelled':
            return 'cancelled';
        default:
            return 'active';
    }
}

export default function OrderStatusBadge({ status }: { status: string }) {
    return (
        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONES[toneOf(status)]}`}>
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
            {getStatusLabel(status)}
        </span>
    );
}
