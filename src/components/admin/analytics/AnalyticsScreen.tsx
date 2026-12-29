'use client';

import { CARD } from '@/components/admin/surfaces';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import { NOTICE } from '@/components/admin/ui/styles';
import AnalyticsFunnelCard from './AnalyticsFunnelCard';
import AnalyticsHeroCard from './AnalyticsHeroCard';
import AnalyticsKpiGrid from './AnalyticsKpiGrid';
import AnalyticsLiveFeedCard from './AnalyticsLiveFeedCard';
import AnalyticsMonthlyCard from './AnalyticsMonthlyCard';
import AnalyticsToolbar from './AnalyticsToolbar';
import AnalyticsTrafficTrendCard from './AnalyticsTrafficTrendCard';
import AnalyticsVisitsCard from './AnalyticsVisitsCard';
import { PlacesReport, SourcesReport } from './AudienceCards';
import { ChoicesReport, SearchesReport, ShirtsReport } from './CatalogCards';
import GoogleSearchView from './google/GoogleSearchView';
import { useSearchConsole } from './google/useSearchConsole';
import { useAnalyticsData } from './useAnalyticsData';
import WhatsAppClicksCard from './WhatsAppClicksCard';

const PAIR = 'grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:items-start';

function StoreReport({ analytics }: { analytics: ReturnType<typeof useAnalyticsData> }) {
    const { data, loading, failed, refresh, activeView, range, bestSellers, kitShares } = analytics;
    if (!data) return <section className={CARD}>{failed ? <LoadFailed onRetry={refresh} /> : <ListLoading label="Cargando analíticas" />}</section>;
    if (activeView === 'overview') {
        return (
            <>
                <AnalyticsVisitsCard range={range} />
                <AnalyticsKpiGrid data={data} loading={loading} />
                <AnalyticsTrafficTrendCard viewsTrend={data.viewsTrend} hourlyData={data.hourlyDistribution} loading={loading} />
                <AnalyticsFunnelCard funnel={data.conversionFunnel} loading={loading} />
                <WhatsAppClicksCard clicks={data.whatsappClicks ?? []} />
            </>
        );
    }
    if (activeView === 'catalog') {
        return (
            <>
                <ShirtsReport data={data} bestSellers={bestSellers} kitShares={kitShares} loading={loading} />
                <div className={PAIR}>
                    <ChoicesReport data={data} loading={loading} />
                    <SearchesReport data={data} loading={loading} />
                </div>
                <AnalyticsHeroCard range={range} />
            </>
        );
    }
    return (
        <>
            <div className={PAIR}>
                <SourcesReport data={data} loading={loading} />
                <PlacesReport data={data} loading={loading} />
            </div>
            <AnalyticsLiveFeedCard recentEvents={data.recentEvents} loading={loading} />
        </>
    );
}

export default function AnalyticsScreen() {
    const analytics = useAnalyticsData();
    const isGoogle = analytics.activeView === 'google';
    const google = useSearchConsole(analytics.range, isGoogle);
    return (
        <div className="space-y-4 sm:space-y-5">
            <AnalyticsToolbar analytics={analytics} loading={isGoogle ? google.loading : analytics.loading} onRefresh={isGoogle ? google.refresh : analytics.refresh} />
            {analytics.data?.tableNeedsMigration && (
                <p className={NOTICE}>Falta crear en Supabase la tabla que guarda las visitas. Los pedidos sí se están contando.</p>
            )}
            {isGoogle ? (
                <GoogleSearchView response={google.response} loading={google.loading} failed={google.failed} onRetry={google.refresh} />
            ) : analytics.activeView === 'monthly' ? (
                <AnalyticsMonthlyCard />
            ) : (
                <StoreReport analytics={analytics} />
            )}
        </div>
    );
}
