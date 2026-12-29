import { Minus, Plus } from 'lucide-react';

interface StepperProps {
    id: string;
    value: number;
    min?: number;
    max: number;
    onChange: (value: number) => void;
}

const BUTTON = 'flex h-11 w-9 shrink-0 cursor-pointer items-center justify-center text-neutral-300 hover:text-white active:scale-90 transition-transform disabled:opacity-30 disabled:pointer-events-none';

/** Cantidades chicas con el pulgar, sin abrir el teclado. */
export default function Stepper({ id, value, min = 1, max, onChange }: StepperProps) {
    return (
        <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-black/40">
            <button type="button" aria-label="Uno menos" disabled={value <= min} onClick={() => onChange(value - 1)} className={BUTTON}>
                <Minus aria-hidden className="h-4 w-4" />
            </button>
            <output id={id} className="text-sm font-bold text-white">
                {value}
            </output>
            <button type="button" aria-label="Uno más" disabled={value >= max} onClick={() => onChange(value + 1)} className={BUTTON}>
                <Plus aria-hidden className="h-4 w-4" />
            </button>
        </div>
    );
}
