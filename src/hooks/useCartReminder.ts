'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CartItem } from '@/context/CartContext';
import { useCartAlertAvailable } from '@/hooks/useCartAlertAvailable';
import { toSavedCartItem } from '@/lib/cart/savedCartItem';

const SAVE_DELAY_MS = 1200;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const headers = { 'Content-Type': 'application/json' };

/** Guarda el carrito mientras la casilla esté marcada, y lo borra al desmarcarla o al comprar. */
export function useCartReminder(email: string, items: CartItem[]) {
    const available = useCartAlertAvailable();
    const [accepted, setAccepted] = useState(false);
    const savedId = useRef<string | null>(null);
    const active = useRef(false);

    const forget = useCallback(() => {
        active.current = false;
        const id = savedId.current;
        savedId.current = null;
        // keepalive: al comprar, la página cambia antes de que termine
        if (id) fetch('/api/cart/saved', { method: 'DELETE', headers, body: JSON.stringify({ id }), keepalive: true }).catch(() => {});
    }, []);

    const change = useCallback((next: boolean) => {
        setAccepted(next);
        if (!next) forget();
    }, [forget]);

    useEffect(() => {
        // Compró o vació el carrito: no queda nada que recordar
        if (items.length === 0) {
            forget();
            return;
        }
        const address = email.trim();
        if (!accepted || !EMAIL.test(address)) return;
        const timer = setTimeout(async () => {
            try {
                const id = savedId.current ?? crypto.randomUUID();
                savedId.current = id;
                active.current = true;
                await fetch('/api/cart/saved', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({ id, email: address, items: items.map(toSavedCartItem) }),
                });
                // Desmarcó o compró mientras se guardaba: se borra lo que acaba de entrar
                if (!active.current) {
                    savedId.current = id;
                    forget();
                }
            } catch {
                // El recordatorio es un extra: nunca interrumpe la compra
            }
        }, SAVE_DELAY_MS);
        return () => clearTimeout(timer);
    }, [accepted, email, forget, items]);

    return { available, accepted, change };
}
