'use client';

import { useId, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { DiscountState } from '@/types/checkout';
import { buttonClass } from '@/lib/ui/button';

interface CouponFieldProps {
    code: string;
    setCode: (code: string) => void;
    state: DiscountState | null;
    isLoading: boolean;
    error: string | null;
    clearError: () => void;
    onApply: () => void;
    onRemove: () => void;
}

/** Cupón plegado: quien no tiene uno no se va del pago a buscarlo. */
export default function CouponField({ code, setCode, state, isLoading, error, clearError, onApply, onRemove }: CouponFieldProps) {
    const [isOpen, setIsOpen] = useState(false);
    const inputId = useId();

    if (state) {
        return (
            <div className="flex items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2 text-emerald-400 font-mono font-bold">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    {code} (-{state.pct}%)
                </span>
                <button type="button" onClick={onRemove} className="py-2 font-semibold text-zinc-300 hover:text-white">
                    Quitar
                </button>
            </div>
        );
    }

    if (!isOpen && !code) {
        return (
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="py-2 text-xs font-semibold text-zinc-300 underline underline-offset-2 hover:text-white"
            >
                ¿Tenés un cupón?
            </button>
        );
    }

    return (
        <div>
            <label htmlFor={inputId} className="block mb-1.5 text-xs text-zinc-300">
                Código de cupón
            </label>
            <div className="flex gap-2">
                <input
                    id={inputId}
                    autoFocus={isOpen}
                    value={code}
                    onChange={(event) => {
                        setCode(event.target.value.toUpperCase());
                        clearError();
                    }}
                    onKeyDown={(event) => {
                        if (event.key !== 'Enter') return;
                        event.preventDefault();
                        onApply();
                    }}
                    autoCapitalize="characters"
                    autoComplete="off"
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-white/35 outline-none text-white font-mono text-base sm:text-xs uppercase"
                />
                <button type="button" onClick={onApply} disabled={isLoading || !code.trim()} className={buttonClass('secondary', 'sm')}>
                    {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-label="Validando" /> : 'Aplicar'}
                </button>
            </div>
            {error && (
                <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-rose-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {error}
                </p>
            )}
        </div>
    );
}
