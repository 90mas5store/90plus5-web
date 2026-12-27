'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useConsentLevel } from '@/hooks/useConsentLevel';
import { INFO_ROUTES } from '@/lib/config/routes';
import { isCheckoutPage } from '@/lib/navigation/purchaseFlow';
import { CONSENT_REOPEN_EVENT, setConsentLevel } from '@/lib/privacy/consent';
import { buttonClass } from '@/lib/ui/button';

/** Pide permiso para medir la visita. Se puede reabrir desde el pie y la política de privacidad. */
export default function CookieConsent() {
    const consent = useConsentLevel();
    const pathname = usePathname();
    // En el pago no se interrumpe al cliente: se pregunta en la siguiente página
    const [reopened, setReopened] = useState(false);
    const show = reopened || (consent === null && !isCheckoutPage(pathname));
    const noticeRef = useRef<HTMLElement>(null);

    const decide = (level: 'all' | 'essential') => {
        setReopened(false);
        setConsentLevel(level);
    };

    useEffect(() => {
        const reopen = () => setReopened(true);
        window.addEventListener(CONSENT_REOPEN_EVENT, reopen);
        return () => window.removeEventListener(CONSENT_REOPEN_EVENT, reopen);
    }, []);

    // Al reabrirlo, el foco va al aviso: está lejos del botón que lo abrió
    useEffect(() => {
        if (reopened) noticeRef.current?.focus();
    }, [reopened]);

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
            aria-label="Permiso de medición"
            tabIndex={-1}
            className="outline-none fixed bottom-0 inset-x-0 z-[60] bg-[#0a0c10] border-t border-white/10 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                <p className="text-xs leading-snug text-neutral-300">
                    ¿Nos dejás medir tu visita para mejorar la tienda?{' '}
                    <Link href={INFO_ROUTES.measurement} className="text-white underline underline-offset-2">
                        Qué medimos
                    </Link>
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => decide('essential')} className={buttonClass('secondary', 'sm', '!px-3')}>
                        Solo necesarias
                    </button>
                    <button type="button" onClick={() => decide('all')} className={buttonClass('primary', 'sm', '!px-3')}>
                        Aceptar
                    </button>
                </div>
            </div>
        </section>
    );
}
