'use client';

import { reopenConsent } from '@/lib/privacy/consent';

/** Vuelve a abrir el aviso para aceptar o retirar el permiso de medición. */
export default function ConsentPreferencesButton({ className, children = 'Cambiar mi decisión' }: { className: string; children?: React.ReactNode }) {
    return (
        <button type="button" onClick={reopenConsent} className={className}>
            {children}
        </button>
    );
}
