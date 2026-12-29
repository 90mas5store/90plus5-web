interface CountTab {
    key: string;
    label: string;
    /** Nombre completo para lectores de pantalla. */
    name?: string;
    count: number;
}

interface CountTabsProps {
    label: string;
    tabs: readonly CountTab[];
    active: string;
    onChange: (key: string) => void;
    disabled?: boolean;
    /** Clases de columnas: el total siempre entra en el ancho. */
    columns: string;
}

/** Etapas con la cantidad de cada una. */
export default function CountTabs({ label, tabs, active, onChange, disabled, columns }: CountTabsProps) {
    return (
        <div role="group" aria-label={label} className={`grid gap-1 rounded-2xl border border-white/[0.08] bg-[#0a0c10]/80 p-1.5 ${columns}`}>
            {tabs.map((tab) => {
                const isActive = tab.key === active;
                return (
                    <button
                        key={tab.key}
                        type="button"
                        aria-pressed={isActive}
                        aria-label={`${tab.name ?? tab.label}: ${tab.count}`}
                        disabled={disabled}
                        onClick={() => onChange(tab.key)}
                        className={`flex min-h-12 flex-col items-center justify-center rounded-xl transition-all active:scale-[0.98] ${
                            isActive ? 'bg-white text-black' : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                        }`}
                    >
                        <span className="text-sm font-black leading-tight tabular-nums">{tab.count}</span>
                        <span className={`text-[11px] leading-tight sm:text-xs ${isActive ? 'font-extrabold' : 'font-semibold'}`}>{tab.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
