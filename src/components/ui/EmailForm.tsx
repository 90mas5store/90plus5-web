'use client';

import { useId, useState, type ReactNode } from 'react';
import { buttonClass } from '@/lib/ui/button';

interface EmailFormProps {
    endpoint: string;
    /** Datos que acompañan al correo. */
    payload?: Record<string, unknown>;
    submitLabel: string;
    /** Reemplaza al formulario cuando sale bien. */
    success: (email: string) => ReactNode;
    variant?: 'primary' | 'secondary';
    /** Solo si el formulario aparece porque la persona lo pidió. */
    autoFocus?: boolean;
}

/** Un campo de correo y su botón. */
export default function EmailForm({ endpoint, payload, submitLabel, success, variant = 'secondary', autoFocus }: EmailFormProps) {
    const id = useId();
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
    const [error, setError] = useState('');

    if (status === 'done') return <div role="status">{success(email.trim())}</div>;

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setStatus('sending');
        setError('');
        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...payload, email }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.error);
            }
            setStatus('done');
        } catch (failure) {
            setError((failure instanceof Error && failure.message) || 'No se pudo enviar. Revisá tu conexión y probá de nuevo.');
            setStatus('idle');
        }
    };

    return (
        <form onSubmit={submit} className="w-full">
            <label htmlFor={id} className="text-sm font-semibold text-neutral-200">Tu correo</label>
            <div className="mt-1.5 flex flex-col sm:flex-row gap-2">
                <input
                    id={id}
                    type="email"
                    required
                    autoFocus={autoFocus}
                    maxLength={254}
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="juan@ejemplo.com"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className="min-h-11 w-full rounded-xl border border-white/[0.14] bg-black/40 px-3.5 text-base sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/40 focus:ring-1 focus:ring-white/30"
                />
                <button type="submit" disabled={status === 'sending'} className={buttonClass(variant, 'md', 'shrink-0')}>
                    {status === 'sending' ? 'Enviando…' : submitLabel}
                </button>
            </div>
            {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-rose-300">{error}</p>}
        </form>
    );
}
