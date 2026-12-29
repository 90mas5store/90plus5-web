'use client';

import { useState } from 'react';
import { INPUT } from '@/components/admin/surfaces';

interface MoneyInputProps {
    id: string;
    value: number;
    onChange: (value: number) => void;
    placeholder?: string;
    /** Sin centavos: el precio de antes se guarda entero. */
    whole?: boolean;
    invalid?: boolean;
}

const toText = (value: number) => (value > 0 ? String(value) : '');
const toNumber = (text: string) => Number(text) || 0;

export default function MoneyInput({ id, value, onChange, placeholder = '0', whole = false, invalid = false }: MoneyInputProps) {
    // El texto propio deja escribir «899.» sin que se borre el punto
    const [text, setText] = useState(toText(value));
    if (toNumber(text) !== Math.max(0, value)) setText(toText(value));

    return (
        <div className="relative">
            <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500">
                L
            </span>
            <input
                id={id}
                type="text"
                inputMode={whole ? 'numeric' : 'decimal'}
                autoComplete="off"
                value={text}
                placeholder={placeholder}
                aria-invalid={invalid}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                    const next = event.target.value.replace(',', '.').replace(whole ? /\D/g : /[^\d.]/g, '');
                    if (!/^\d{0,5}(\.\d{0,2})?$/.test(next)) return;
                    setText(next);
                    onChange(toNumber(next));
                }}
                className={`${INPUT} min-h-11 !pl-7 !pr-2 !text-base sm:!text-sm font-mono ${invalid ? '!border-red-400/60' : ''}`}
            />
        </div>
    );
}
