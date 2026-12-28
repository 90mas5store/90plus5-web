'use client';

import EmailForm from '@/components/ui/EmailForm';

export default function OrderAccessForm({ linkMinutes }: { linkMinutes: number }) {
    return (
        <EmailForm
            endpoint="/api/orders/access"
            submitLabel="Enviarme el enlace"
            variant="primary"
            success={(email) => (
                <>
                    <p className="text-base font-extrabold text-white">Revisá tu correo</p>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-300">
                        Si hay pedidos con <strong className="break-all text-white">{email}</strong>, te llega un enlace que vence en{' '}
                        {linkMinutes} minutos. Si no lo ves, buscalo en correo no deseado.
                    </p>
                </>
            )}
        />
    );
}
