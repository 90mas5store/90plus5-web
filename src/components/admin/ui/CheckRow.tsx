import { Check } from 'lucide-react';

interface CheckRowProps {
    title: string;
    /** Datos cortos. Los vacíos se saltan y el resto se separa con «·». */
    details?: (string | false | null | undefined)[];
    checked: boolean;
    disabled?: boolean;
    onToggle: () => void;
}

/** Fila de una lista donde se eligen varios. */
export default function CheckRow({ title, details = [], checked, disabled = false, onToggle }: CheckRowProps) {
    return (
        <li>
            <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                disabled={disabled}
                onClick={onToggle}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2.5 text-left transition-opacity active:opacity-70 disabled:cursor-default disabled:opacity-40"
            >
                <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${checked ? 'border-white bg-white text-black' : 'border-white/25'}`}>
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-bold text-white">{title}</span>
                    <span className="mt-0.5 block break-words text-xs text-neutral-400">{details.filter(Boolean).join(' · ')}</span>
                </span>
            </button>
        </li>
    );
}
