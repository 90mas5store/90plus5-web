interface SwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    hint?: string;
    /** Solo el interruptor y su nombre, para ponerlo junto a un título. */
    inline?: boolean;
}

export default function Switch({ checked, onChange, label, hint, inline = false }: SwitchProps) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`flex min-h-11 shrink-0 cursor-pointer select-none items-center gap-3 text-left ${inline ? '' : 'w-full justify-between'}`}
        >
            <span className="min-w-0">
                <span className={`block text-sm font-semibold ${checked ? 'text-white' : 'text-neutral-400'}`}>{label}</span>
                {hint && <span className="block text-xs text-neutral-400">{hint}</span>}
            </span>
            <span
                aria-hidden
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-emerald-500' : 'bg-white/15'}`}
            >
                <span
                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform motion-reduce:transition-none ${checked ? 'translate-x-5' : ''}`}
                />
            </span>
        </button>
    );
}
