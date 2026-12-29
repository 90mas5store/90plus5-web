import type { SearchConsoleReport } from '@/lib/search-console/types';
import Kpis from '../Kpis';
import { formatNumber } from '../numbers';

const change = (current: number, previous?: number) => (previous ? Math.round(((current - previous) / previous) * 100) : null);

export default function GoogleKpis({ report }: { report: SearchConsoleReport }) {
    const { totals, previousTotals: previous } = report;
    // Sin apariciones no existe una posición media: mostrar 0 parecería el primer lugar.
    const position = (metrics: typeof totals) => (metrics.impressions > 0 ? String(metrics.position) : '–');
    const before = (value: string | null) => [value === null ? 'Todo el historial' : `Antes: ${value}`];
    return (
        <Kpis
            items={[
                { label: 'Clics', value: formatNumber(totals.clicks), change: change(totals.clicks, previous?.clicks), details: before(previous && formatNumber(previous.clicks)) },
                { label: 'Apariciones', value: formatNumber(totals.impressions), change: change(totals.impressions, previous?.impressions), details: before(previous && formatNumber(previous.impressions)) },
                { label: 'Tocan el enlace', value: `${totals.ctr}%`, details: before(previous && `${previous.ctr}%`) },
                { label: 'Posición media', value: position(totals), details: before(previous && position(previous)) },
            ]}
        />
    );
}
