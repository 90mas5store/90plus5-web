'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart, type CartItem } from '@/context/CartContext';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import { buttonClass } from '@/lib/ui/button';

/** Devuelve el carrito guardado y lleva al checkout, si todo sigue disponible. */
export default function RestoreCart({ token }: { token: string }) {
    const router = useRouter();
    const { mergeItems } = useCart();
    const started = useRef(false);
    const [result, setResult] = useState<{ title: string; text: string; canContinue: boolean } | null>(null);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        (async () => {
            try {
                const res = await fetch('/api/cart/saved', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token }),
                });
                const data: { items?: CartItem[]; saved?: number; error?: string } | null = await res.json().catch(() => null);
                if (!res.ok || !data?.items) throw new Error(data?.error);
                if (data.items.length === 0) {
                    setResult({ title: 'Ya no están disponibles', text: 'Los modelos que habías elegido salieron del catálogo.', canContinue: false });
                    return;
                }
                mergeItems(data.items);
                if (data.items.length === data.saved) {
                    router.replace('/checkout');
                    return;
                }
                setResult({ title: 'Recuperamos parte de tu carrito', text: 'Algunos modelos ya no están disponibles y los quitamos.', canContinue: true });
            } catch (failure) {
                setResult({
                    title: 'No pudimos abrir tu carrito',
                    text: (failure instanceof Error && failure.message) || 'Revisá tu conexión y volvé a tocar el enlace del correo.',
                    canContinue: false,
                });
            }
        })();
    }, [mergeItems, router, token]);

    if (!result) return <p role="status" className="mt-6 text-sm text-neutral-300">Buscando lo que habías elegido…</p>;

    return (
        <div role="status" className="mt-6">
            <p className="text-lg font-extrabold text-white">{result.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-300">{result.text}</p>
            <Link href={result.canContinue ? '/checkout' : CATALOG_BASE_PATH} className={buttonClass('primary', 'md', 'mt-5 w-full sm:w-auto')}>
                {result.canContinue ? 'Terminar mi pedido' : 'Ver el catálogo'}
            </Link>
        </div>
    );
}
