'use client';

import { useState } from 'react';
import EmailForm from '@/components/ui/EmailForm';
import { useCart } from '@/context/CartContext';
import { useCartAlertAvailable } from '@/hooks/useCartAlertAvailable';
import { toSavedCartItem } from '@/lib/cart/savedCartItem';

/** Para quien no compra hoy: su carrito le llega al correo y lo abre desde ahí. */
export default function EmailCart() {
    const { items } = useCart();
    const available = useCartAlertAvailable();
    const [open, setOpen] = useState(false);

    if (!available) return null;
    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="mt-2 w-full min-h-11 text-sm font-semibold text-neutral-200 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white"
            >
                Mandame este carrito al correo
            </button>
        );
    }
    return (
        <div className="mt-4">
            <EmailForm
                endpoint="/api/cart/email"
                payload={{ items: items.map(toSavedCartItem) }}
                submitLabel="Mandar"
                autoFocus
                success={(email) => (
                    <p className="text-sm leading-relaxed text-neutral-200">
                        <strong className="text-white">¡Listo!</strong> Tu carrito va en camino a <strong className="break-all text-white">{email}</strong>.
                    </p>
                )}
            />
            <p className="mt-2 text-xs text-neutral-400">Te llega ya, y un solo recordatorio si no lo terminás.</p>
        </div>
    );
}
