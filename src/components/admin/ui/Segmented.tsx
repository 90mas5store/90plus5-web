interface SegmentedProps<T extends string> {
    label: string;
    options: readonly { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    /** Nombres largos: dos por fila en el celular. */
    wrap?: boolean;
    className?: string;
}

/** Dos a cuatro vistas de una pantalla. Reparte el ancho: nunca se desplaza de lado. */
export default function Segmented<T extends string>({ label, options, value, onChange, wrap = false, className = '' }: SegmentedProps<T>) {
    return (
        <div
            role="group"
            aria-label={label}
            className={`grid gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.04] p-1 ${wrap ? 'grid-cols-2 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none' : 'auto-cols-fr grid-flow-col'} ${className}`}
        >
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={`min-h-11 rounded-xl px-1 text-xs sm:text-sm transition-all active:scale-[0.98] ${
                        option.value === value ? 'bg-white font-extrabold text-black' : 'font-semibold text-neutral-300 hover:bg-white/5 hover:text-white'
                    }`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
