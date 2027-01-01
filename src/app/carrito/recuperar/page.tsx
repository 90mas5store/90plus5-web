import type { Metadata } from 'next';
import RestoreCart from '@/components/alerts/RestoreCart';
import InfoPage from '@/components/help/InfoPage';

export const metadata: Metadata = {
    title: 'Recuperar carrito',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
};

export default async function RecuperarCarritoPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
    const { t } = await searchParams;
    return (
        <InfoPage title="Tu carrito" intro="Abrimos lo que habías elegido, con los precios de hoy.">
            <RestoreCart token={String(t ?? '')} />
        </InfoPage>
    );
}
