import { CARD } from '@/components/admin/surfaces';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import { HINT } from '@/components/admin/ui/styles';
import { periodLabel } from '@/lib/analytics/periodLabel';
import type { SearchConsoleResponse } from '@/lib/search-console/types';
import GoogleKpis from './GoogleKpis';
import GoogleRowsCard from './GoogleRowsCard';
import GoogleSetupCard from './GoogleSetupCard';
import GoogleSitemapsCard from './GoogleSitemapsCard';
import GoogleTrendCard from './GoogleTrendCard';

interface GoogleSearchViewProps {
    response: SearchConsoleResponse | null;
    loading: boolean;
    failed: boolean;
    onRetry: () => void;
}

export default function GoogleSearchView({ response, loading, failed, onRetry }: GoogleSearchViewProps) {
    if (failed) return <section className={CARD}><LoadFailed onRetry={onRetry} /></section>;
    if (loading || !response) return <section className={CARD}><ListLoading label="Cargando datos de Google" /></section>;
    if (response.status !== 'ready') return <GoogleSetupCard response={response as Exclude<SearchConsoleResponse, { status: 'ready' }>} />;

    const { report } = response as Extract<SearchConsoleResponse, { status: 'ready' }>;
    return (
        <>
            <p className={HINT}>
                Del {periodLabel(report.startDate)} al {periodLabel(report.endDate)}. Google publica los datos con unos días de atraso.
            </p>
            <GoogleKpis report={report} />
            <GoogleTrendCard trend={report.trend} />
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:items-start">
                <GoogleRowsCard title="Búsquedas que traen clientes" description="Lo que escriben en Google antes de entrar a la tienda." emptyText="Sin búsquedas en estas fechas" rows={report.topQueries} />
                <GoogleRowsCard title="Oportunidades" description="Búsquedas cerca de los primeros resultados: mejorá el texto de esas páginas." emptyText="Todavía no hay oportunidades claras" rows={report.opportunities} />
                <GoogleRowsCard title="Páginas con más clics" description="A dónde entran los que llegan desde Google." emptyText="Sin páginas en estas fechas" rows={report.topPages} isUrl />
                <GoogleSitemapsCard sitemaps={report.sitemaps} />
            </div>
        </>
    );
}
