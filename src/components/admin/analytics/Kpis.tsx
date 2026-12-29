import { LABEL } from '@/components/admin/ui/styles';

export interface Kpi {
    label: string;
    value: string;
    /** Cambio contra el período anterior, en porcentaje. */
    change?: number | null;
    details: string[];
}

function Change({ value }: { value: number }) {
    if (value === 0) return <span className="text-neutral-400">igual que antes</span>;
    return <span className={value > 0 ? 'text-white' : 'text-primary'}>{`${value > 0 ? '+' : '−'}${Math.abs(value)}% que antes`}</span>;
}

/** Los números principales: una sola tarjeta dividida, no una caja por número. */
export default function Kpis({ items, loading = false }: { items: Kpi[]; loading?: boolean }) {
    return (
        <dl aria-busy={loading} className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] sm:rounded-3xl lg:grid-cols-4">
            {items.map(({ label, value, change, details }) => (
                <div key={label} className="bg-[#0a0c10] p-4 sm:p-5">
                    <dt className={LABEL}>{label}</dt>
                    <dd className={`mt-1.5 ${loading ? 'opacity-40' : ''}`}>
                        <span className="block text-2xl font-black tracking-tight text-white sm:text-3xl">{value}</span>
                        <span className="mt-1 block space-y-0.5 text-xs leading-relaxed text-neutral-400">
                            {change != null && (
                                <span className="block font-semibold">
                                    <Change value={change} />
                                </span>
                            )}
                            {details.map((detail) => (
                                <span key={detail} className="block">
                                    {detail}
                                </span>
                            ))}
                        </span>
                    </dd>
                </div>
            ))}
        </dl>
    );
}
