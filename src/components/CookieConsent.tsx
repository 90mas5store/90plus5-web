'use client';

import { useClientValue, subscribeToWindowEvents } from '@/hooks/useClientValue';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isCheckoutPage } from '@/lib/navigation/purchaseFlow';
import { buttonClass } from '@/lib/ui/button';

export const CONSENT_STORAGE_KEY = '90plus5_cookie_consent';
export const CONSENT_CHANGED_EVENT = 'cookie_consent_changed';

export type ConsentLevel = 'all' | 'essential' | null;

export function getConsentLevel(): ConsentLevel {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage.getItem(CONSENT_STORAGE_KEY) as ConsentLevel;
    } catch {
        return null;
    }
}

const subscribeToConsent = subscribeToWindowEvents(CONSENT_CHANGED_EVENT, 'storage');

/**
 * Nivel de consentimiento actual. En el servidor devuelve "pending"
 * (desconocido) para no mostrar ni ocultar nada antes de hidratar.
 */
export function useConsentLevel(): ConsentLevel | 'pending' {
    return useClientValue<ConsentLevel | 'pending'>(getConsentLevel, 'pending', subscribeToConsent);
}

export default function CookieConsent() {
    const consent = useConsentLevel();
    const pathname = usePathname();
    // En el pago no se interrumpe al cliente: se pregunta en la siguiente página
    const show = consent === null && !isCheckoutPage(pathname);
    const noticeRef = useRef<HTMLElement>(null);

    const handleAccept = (level: 'all' | 'essential') => {
        try {
            window.localStorage.setItem(CONSENT_STORAGE_KEY, level);
        } catch {
            /* almacenamiento bloqueado: el banner se cerrará igual en esta sesión */
        }
        window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
    };

    // Reserva su alto: menú, WhatsApp y barra de compra suben en vez de quedar tapados
    useEffect(() => {
        const notice = noticeRef.current;
        if (!show || !notice) return;
        const root = document.documentElement;
        const update = () => root.style.setProperty('--consent-height', `${notice.offsetHeight}px`);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(notice);
        return () => {
            observer.disconnect();
            root.style.removeProperty('--consent-height');
        };
    }, [show]);

    if (!show) return null;

    return (
        <section
            ref={noticeRef}
            aria-label="Aviso de cookies"
            className="fixed bottom-0 inset-x-0 z-[60] bg-[#0a0c10] border-t border-white/10 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                <p className="text-[11px] sm:text-xs leading-snug text-neutral-300">
                    Usamos cookies para medir y mejorar la tienda.{' '}
                    <Link href="/legal/privacidad" className="text-white underline underline-offset-2">
                        Privacidad
                    </Link>
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => handleAccept('essential')} className={buttonClass('secondary', 'sm', '!px-3')}>
                        Solo necesarias
                    </button>
                    <button type="button" onClick={() => handleAccept('all')} className={buttonClass('primary', 'sm', '!px-3')}>
                        Aceptar
                    </button>
                </div>
            </div>
        </section>
    );
}
