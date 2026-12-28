'use client';

import { useId, useState } from 'react';
import { buttonClass } from '@/lib/ui/button';

interface TrackingSearchFormProps {
    initialCode: string;
    loading: boolean;
    error: string;
    onSearch: (code: string) => void;
}

export default function TrackingSearchForm({ initialCode, loading, error, onSearch }: TrackingSearchFormProps) {
    const id = useId();
    const [code, setCode] = useState(initialCode);

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        onSearch(code);
    };

    return (
        <form onSubmit={submit} className="mt-6 max-w-xl">
            <label htmlFor={id} className="text-sm font-semibold text-neutral-200">Código de tu pedido</label>
            <div className="mt-1.5 flex flex-col sm:flex-row gap-2">
                <input
                    id={id}
                    type="text"
                    required
                    maxLength={40}
                    enterKeyHint="search"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="Ej.: A0EEBC99"
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${id}-help`}
                    className="min-h-11 w-full rounded-xl border border-white/[0.14] bg-black/40 px-3.5 font-mono text-base sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/40 focus:ring-1 focus:ring-white/30"
                />
                <button type="submit" disabled={loading} className={buttonClass('primary', 'md', 'shrink-0')}>
                    {loading ? 'Buscando…' : 'Buscar pedido'}
                </button>
            </div>
            <p id={`${id}-help`} role={error ? 'alert' : undefined} className={`mt-2 text-sm ${error ? 'text-rose-300' : 'text-neutral-400'}`}>
                {error || 'Son 8 caracteres. Está en el correo de confirmación.'}
            </p>
        </form>
    );
}
