import type { LucideIcon } from 'lucide-react';

export interface PageTab<T extends string> {
    key: T;
    label: string;
    icon: LucideIcon;
}

interface PageTabsProps<T extends string> {
    label: string;
    tabs: readonly PageTab<T>[];
    active: T;
    onChange: (tab: T) => void;
}

/** Subpáginas de una pantalla. Tres por fila en el celular, dos si son cuatro, y una sola fila en la computadora: nunca se desplaza de lado. */
export default function PageTabs<T extends string>({ label, tabs, active, onChange }: PageTabsProps<T>) {
    return (
        <nav aria-label={label} className="flex flex-wrap gap-1 rounded-2xl border border-white/[0.08] bg-[#0a0c10]/80 p-1.5">
            {tabs.map(({ key, label: text, icon: Icon }) => (
                <button
                    key={key}
                    type="button"
                    aria-current={key === active ? 'page' : undefined}
                    onClick={() => onChange(key)}
                    className={`flex min-h-11 flex-1 ${tabs.length === 4 ? 'basis-[45%]' : 'basis-[30%]'} cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs transition-all active:scale-[0.98] md:basis-auto ${
                        key === active ? 'bg-white font-extrabold text-black' : 'font-semibold text-neutral-300 hover:bg-white/5 hover:text-white'
                    }`}
                >
                    <Icon aria-hidden className="h-3.5 w-3.5 shrink-0" />
                    {text}
                </button>
            ))}
        </nav>
    );
}
