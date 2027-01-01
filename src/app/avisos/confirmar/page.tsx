import type { Metadata } from 'next';
import ConfirmAlert from '@/components/alerts/ConfirmAlert';
import InfoPage from '@/components/help/InfoPage';

export const metadata: Metadata = {
    title: 'Confirmar aviso',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
};

export default async function ConfirmarAvisoPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
    const { t } = await searchParams;
    return (
        <InfoPage title="Confirmá tu aviso" intro="Un toque más y te escribimos cuando haya novedades.">
            <ConfirmAlert token={String(t ?? '')} />
        </InfoPage>
    );
}
