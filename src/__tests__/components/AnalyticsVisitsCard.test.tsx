import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import AnalyticsVisitsCard from '@/components/admin/analytics/AnalyticsVisitsCard';
import type { VisitsReport } from '@/lib/analytics/visits';

const answer = (report: VisitsReport) => vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(report))));
afterEach(() => vi.unstubAllGlobals());

it('muestra el total, el promedio y de dónde llegan', async () => {
    answer({
        since: '2030-01-01',
        total: 8,
        dailyAverage: 5,
        days: [{ day: '2030-01-01', visits: 1 }, { day: '2030-01-02', visits: 5 }, { day: '2030-01-03', visits: 2 }],
        sources: [{ source: 'Instagram', visits: 6 }, { source: 'Google', visits: 2 }],
    });
    render(<AnalyticsVisitsCard range="7d" />);
    expect(await screen.findByText('8 visitas')).toBeInTheDocument();
    expect(screen.getByText(/5 visitas por día en promedio/)).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Visitas por día' })).toBeInTheDocument();
});

it('sin conteo todavía lo dice, en vez de mostrar ceros', async () => {
    answer({ since: null, total: 0, dailyAverage: null, days: [], sources: [] });
    render(<AnalyticsVisitsCard range="7d" />);
    expect(await screen.findByText('Sin visitas contadas en estas fechas')).toBeInTheDocument();
});
