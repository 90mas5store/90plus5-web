import ShowMore from '@/components/admin/ui/ShowMore';

export interface BarItem {
    key: string;
    label: string;
    /** Datos cortos debajo del nombre. Los vacíos se saltan. */
    details?: (string | false | null | undefined)[];
    value: string;
    /** Largo de la barra, contra la fila más grande. */
    amount: number;
}

/** Comparación de cualquier cosa: nombre, dato y una barra del largo que le toca. */
export default function Bars({ items }: { items: readonly BarItem[] }) {
    const max = Math.max(...items.map(({ amount }) => amount), 1);
    return (
        <ShowMore items={items}>
            {(shown) => (
                <ol className="space-y-3.5 pb-2">
                    {shown.map(({ key, label, details = [], value, amount }) => {
                        const detail = details.filter(Boolean).join(' · ');
                        return (
                            <li key={key}>
                                <div className="flex items-baseline justify-between gap-3 text-sm">
                                    <span className="min-w-0 break-words font-bold text-white">{label}</span>
                                    <span className="shrink-0 font-bold tabular-nums text-white">{value}</span>
                                </div>
                                {detail && <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">{detail}</p>}
                                <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                                    <div className="h-full rounded-full bg-primary" style={{ width: `${amount > 0 ? Math.max((amount / max) * 100, 2) : 0}%` }} />
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </ShowMore>
    );
}
