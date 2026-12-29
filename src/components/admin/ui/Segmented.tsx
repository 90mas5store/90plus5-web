interface SegmentedProps<T extends string> {
    label: string;
    options: readonly { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
}

/** Dos a cuatro vistas de una pantalla. Reparte el ancho: nunca se desplaza de lado. */
export default function Segmented<T extends string>({ label, options, value, onChange, className = '' }: SegmentedProps<T>) {
    return (
        <div
            role="group"
            aria-label={label}
            className={`grid auto-cols-fr grid-flow-col gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.04] p-1 ${className}`}
        >
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={`min-h-11 rounded-xl px-2 text-xs sm:text-sm transition-all active:scale-[0.98] ${
                        option.value === value ? 'bg-white font-extrabold text-black' : 'font-semibold text-neutral-300 hover:bg-white/5 hover:text-white'
                    }`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
