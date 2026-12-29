export interface QuickPick {
    label: string;
    active?: boolean;
    onPick: () => void;
}

/** Valores que se usan seguido, para no escribirlos. */
export default function QuickPicks({ label, items }: { label: string; items: QuickPick[] }) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
            {items.map(({ label: text, active = false, onPick }) => (
                <button
                    key={text}
                    type="button"
                    aria-pressed={active}
                    onClick={onPick}
                    className={`min-h-11 cursor-pointer rounded-xl px-3 text-xs transition-all active:scale-95 ${
                        active ? 'bg-white font-extrabold text-black' : 'bg-white/[0.06] font-semibold text-neutral-200 hover:bg-white/10'
                    }`}
                >
                    {text}
                </button>
            ))}
        </div>
    );
}
