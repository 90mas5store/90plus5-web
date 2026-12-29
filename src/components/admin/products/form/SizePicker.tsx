import type { AdminSize } from '@/types/adminProduct';
import {
    isOptionSelected,
    replaceStraySizes,
    setAllOptions,
    straySizes,
    toggleOption,
    type SizeOption,
} from '@/lib/products/editor/sizeOptions';
import { LABEL, NOTICE, TEXT_BUTTON } from '@/components/admin/ui/styles';

interface SizePickerProps {
    options: SizeOption[];
    allSizes: AdminSize[];
    selected: Set<string>;
    onChange: (selected: Set<string>) => void;
    /** Pone estas mismas tallas en las demás versiones. */
    onCopy?: () => void;
}

export default function SizePicker({ options, allSizes, selected, onChange, onCopy }: SizePickerProps) {
    const chosen = options.filter((option) => isOptionSelected(option, selected, allSizes));
    const stray = straySizes(options, selected, allSizes);
    const allOn = options.length > 0 && chosen.length === options.length;

    return (
        <div>
            <div className="flex items-center justify-between gap-3">
                <span className={LABEL}>Tallas · {chosen.length + stray.length}</span>
                <span className="flex items-center gap-4">
                    {onCopy && (
                        <button type="button" onClick={onCopy} className={TEXT_BUTTON}>
                            Copiar a las demás
                        </button>
                    )}
                    <button type="button" onClick={() => onChange(setAllOptions(options, !allOn, selected, allSizes))} className={TEXT_BUTTON}>
                        {allOn ? 'Ninguna' : 'Todas'}
                    </button>
                </span>
            </div>
            <div role="group" aria-label="Tallas" className="flex flex-wrap gap-2">
                {options.map((option) => {
                    const isSelected = isOptionSelected(option, selected, allSizes);
                    return (
                        <button
                            key={option.key}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onChange(toggleOption(option, selected, allSizes))}
                            className={`min-h-11 min-w-[3.25rem] rounded-xl border px-3 text-sm font-bold active:scale-[0.96] transition-all ${
                                isSelected ? 'border-white/70 bg-white/10 text-white' : 'border-white/[0.08] text-neutral-500 hover:text-neutral-300'
                            }`}
                        >
                            {option.label}
                            {option.extraCost > 0 && <span className="ml-1 text-xs font-normal text-neutral-400">+{option.extraCost}</span>}
                        </button>
                    );
                })}
                {options.length === 0 && <p className="text-sm text-neutral-400">No hay tallas para esta categoría y este público.</p>}
            </div>
            {stray.length > 0 && (
                <div className="mt-3">
                    <p className={NOTICE}>
                        En la tienda también salen {stray.map((size) => size.label).join(', ')}, que no son de este público.
                    </p>
                    <button type="button" onClick={() => onChange(replaceStraySizes(options, selected, allSizes))} className={`${TEXT_BUTTON} !text-white`}>
                        Dejar solo las que corresponden
                    </button>
                </div>
            )}
        </div>
    );
}
