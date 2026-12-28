'use client';

import { useRouter } from 'next/navigation';

/** Cierra la sesión de Mis pedidos en este dispositivo. */
export default function SignOutOrders() {
    const router = useRouter();
    return (
        <button
            type="button"
            onClick={async () => {
                await fetch('/api/orders/access', { method: 'DELETE' });
                router.refresh();
            }}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-neutral-400 hover:text-white cursor-pointer"
        >
            Salir en este dispositivo
        </button>
    );
}
