import { Check } from 'lucide-react';

interface TermsCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

/** Aceptación de términos: la casilla real recibe foco y teclado; el cuadro es solo su dibujo. */
export default function TermsCheckbox({ checked, onChange }: TermsCheckboxProps) {
    return (
        <label className="flex items-start gap-3 py-1 cursor-pointer select-none">
            <input
                type="checkbox"
                className="peer sr-only"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
            />
            <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-white peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#0a0c10] ${
                    checked ? 'bg-white border-white text-black' : 'border-white/40 bg-black/40'
                }`}
            >
                {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
            <span className="text-xs text-zinc-300 leading-snug pt-0.5">
                Acepto los{' '}
                <a href="/legal/terminos" target="_blank" rel="noopener" className="text-white underline underline-offset-2">
                    términos de servicio
                </a>{' '}
                y las{' '}
                <a href="/legal/envios" target="_blank" rel="noopener" className="text-white underline underline-offset-2">
                    políticas de entrega
                </a>
                .
            </span>
        </label>
    );
}
