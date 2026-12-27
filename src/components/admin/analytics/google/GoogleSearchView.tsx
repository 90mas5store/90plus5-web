import React from 'react';
import { Loader2 } from 'lucide-react';
import type { SearchConsoleResponse } from '@/lib/search-console/types';
import GoogleKpis from './GoogleKpis';
import GoogleRowsCard from './GoogleRowsCard';
import GoogleSetupCard from './GoogleSetupCard';
import GoogleSitemapsCard from './GoogleSitemapsCard';
import GoogleTrendCard from './GoogleTrendCard';
import { CARD_CLASS } from './styles';

interface GoogleSearchViewProps {
    response: SearchConsoleResponse | null;
    loading: boolean;
    failed: boolean;
}

export default function GoogleSearchView({ response, loading, failed }: GoogleSearchViewProps) {
    if (failed) {
        return (
            <div className={`${CARD_CLASS} text-center`} role="alert">
                <p className="text-sm font-bold text-white">No se pudo consultar Google</p>
                <p className="text-xs text-neutral-400 mt-1">Usa el botón de actualizar para intentarlo de nuevo.</p>
            </div>
        );
    }
    if (loading || !response) {
        return (
            <div className={`${CARD_CLASS} flex justify-center`} role="status" aria-label="Cargando datos de Google">
                <Loader2 className="w-6 h-6 animate-spin text-neutral-500" />
            </div>
        );
    }
    if (response.status !== 'ready') return <GoogleSetupCard response={response as Exclude<SearchConsoleResponse, { status: 'ready' }>} />;

    const { report } = response as Extract<SearchConsoleResponse, { status: 'ready' }>;
    return (
        <div className="space-y-4 sm:space-y-5">
            <p className="text-xs text-neutral-400 px-1">
                Del {report.startDate} al {report.endDate} · Google publica los datos definitivos con unos días de retraso
            </p>
            <GoogleKpis report={report} />
            <GoogleTrendCard trend={report.trend} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                <GoogleRowsCard
                    title="Búsquedas que traen clientes"
                    description="Lo que la gente escribe en Google antes de ver la tienda"
                    emptyText="Google no reportó búsquedas en este período."
                    rows={report.topQueries}
                />
                <GoogleRowsCard
                    title="Oportunidades"
                    description="Búsquedas cerca de los primeros resultados: mejora el texto de esas páginas"
                    emptyText="Aún no hay búsquedas con suficientes impresiones cerca de los primeros resultados."
                    rows={report.opportunities}
                />
                <GoogleRowsCard
                    title="Páginas con más clics"
                    description="Dónde aterrizan los visitantes que llegan desde Google"
                    emptyText="Google no reportó páginas en este período."
                    rows={report.topPages}
                    isUrl
                />
                <GoogleSitemapsCard sitemaps={report.sitemaps} />
            </div>
        </div>
    );
}
