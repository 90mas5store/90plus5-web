import type { ReactNode } from 'react';

export interface Fact {
    label: string;
    value: ReactNode;
    /** Resultado: va más fuerte que los demás. */
    strong?: boolean;
    /** Acción pegada al dato que cambia. */
    action?: ReactNode;
}

/** Datos con su nombre, uno por renglón. Los vacíos se saltan. */
export default function Facts({ items }: { items: (Fact | false | null | undefined)[] }) {
    return (
        <dl className="divide-y divide-white/[0.06]">
            {items.filter((item): item is Fact => !!item).map(({ label, value, strong, action }) => (
                <div key={label} className="flex min-h-11 items-center justify-between gap-3 text-sm">
                    <dt className={`shrink-0 ${strong ? 'font-bold text-white' : 'text-neutral-400'}`}>{label}</dt>
                    <dd className={`flex min-w-0 items-center justify-end text-right ${strong ? 'font-black text-white' : 'font-semibold text-neutral-200'}`}>
                        <span className="min-w-0 break-words py-2">{value}</span>
                        {action}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
