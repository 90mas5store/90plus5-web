'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import { buttonClass } from '@/lib/ui/button';

/** Pide un toque: los antivirus abren los enlaces del correo por su cuenta y activarían avisos que nadie pidió. */
export default function ConfirmAlert({ token }: { token: string }) {
    const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
    const [message, setMessage] = useState('');

    const confirm = async () => {
        setStatus('sending');
        setMessage('');
        try {
            const res = await fetch('/api/alerts/confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) throw new Error(data?.error);
            setMessage(data?.label ? `Te vamos a escribir sobre ${data.label}.` : 'Tu aviso quedó activo.');
            setStatus('done');
        } catch (failure) {
            setMessage((failure instanceof Error && failure.message) || 'No se pudo activar. Revisá tu conexión.');
            setStatus('idle');
        }
    };

    if (status === 'done') {
        return (
            <div role="status" className="mt-6">
                <p className="text-lg font-extrabold text-white">Listo</p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-300">{message} Cada correo trae un enlace para dejar de recibirlos.</p>
                <Link href={CATALOG_BASE_PATH} className={buttonClass('primary', 'md', 'mt-5 w-full sm:w-auto')}>Ver el catálogo</Link>
            </div>
        );
    }

    return (
        <div className="mt-6">
            <button type="button" onClick={confirm} disabled={status === 'sending'} className={buttonClass('primary', 'md', 'w-full sm:w-auto')}>
                {status === 'sending' ? 'Activando…' : 'Activar el aviso'}
            </button>
            {message && <p role="alert" className="mt-3 text-sm text-rose-300">{message}</p>}
        </div>
    );
}
