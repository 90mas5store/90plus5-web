'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import HelpItems from '@/components/help/HelpItems';
import InfoPage from '@/components/help/InfoPage';
import type { HelpItem } from '@/lib/config/helpCenter';
import { INFO_ROUTES } from '@/lib/config/routes';
import TrackingResult from './TrackingResult';
import TrackingSearchForm from './TrackingSearchForm';
import type { TrackingOrder } from './TrackingTypes';

const TITLE = 'Rastreá tu pedido';
const INTRO = 'Mirá en qué etapa va, cuánto te falta pagar y cuándo cambió por última vez.';
const LINK = 'inline-flex min-h-11 items-center text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white';

/** El código queda en la dirección para que el cliente pueda guardarla o recargar. */
function rememberInUrl(code: string | null) {
    const url = new URL(window.location.href);
    if (code) url.searchParams.set('order', code);
    else url.searchParams.delete('order');
    window.history.replaceState({}, '', url.toString());
}

function TrackingContent({ helpItems }: { helpItems: HelpItem[] }) {
    const codeInUrl = useSearchParams().get('order') ?? '';
    const [order, setOrder] = useState<TrackingOrder | null>(null);
    const [loading, setLoading] = useState(Boolean(codeInUrl));
    const [error, setError] = useState('');

    const search = useCallback(async (raw: string) => {
        const code = raw.trim().replace(/^#/, '');
        if (!code) return;
        setLoading(true);
        setError('');
        try {
            const res = await fetch(`/api/orders/track?id=${encodeURIComponent(code)}`);
            const data = await res.json();
            if (!data.success || !data.order) throw new Error(data.error);
            setOrder(data.order);
            rememberInUrl(code);
        } catch (failure) {
            const isOffline = failure instanceof TypeError || failure instanceof SyntaxError;
            setError((!isOffline && failure instanceof Error && failure.message) || 'No pudimos consultar el pedido. Revisá tu conexión y probá de nuevo.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (codeInUrl) search(codeInUrl);
        // Solo al llegar con un enlace: después manda el formulario
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (order) {
        return (
            <InfoPage title={order.status.label} intro={order.status.desc}>
                <TrackingResult order={order} />
                <button
                    type="button"
                    onClick={() => {
                        setOrder(null);
                        rememberInUrl(null);
                    }}
                    className={LINK}
                >
                    Buscar otro pedido
                </button>
            </InfoPage>
        );
    }

    if (loading && codeInUrl && !error) {
        return <InfoPage title={TITLE} intro={<span role="status">Buscando tu pedido…</span>}>{null}</InfoPage>;
    }

    return (
        <InfoPage title={TITLE} intro={INTRO}>
            <TrackingSearchForm initialCode={codeInUrl} loading={loading} error={error} onSearch={search} />
            <Link href={INFO_ROUTES.orders} className={`mt-2 ${LINK}`}>No tengo el código: entrar con mi correo</Link>
            {helpItems.length > 0 && (
                <section className="mt-10">
                    <h2 className="mb-3 text-xl sm:text-2xl font-black tracking-tight">Preguntas frecuentes</h2>
                    <HelpItems items={helpItems} />
                    <Link href={INFO_ROUTES.help} className={`mt-1 ${LINK}`}>Ver toda la ayuda</Link>
                </section>
            )}
        </InfoPage>
    );
}

export default function TrackingPageContent({ helpItems }: { helpItems: HelpItem[] }) {
    return (
        <Suspense fallback={<InfoPage title={TITLE} intro={INTRO}>{null}</InfoPage>}>
            <TrackingContent helpItems={helpItems} />
        </Suspense>
    );
}
