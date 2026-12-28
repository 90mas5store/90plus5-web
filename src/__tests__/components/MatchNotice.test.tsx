import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import MatchNotice from '@/components/product/MatchNotice';
import type { LiveMatchData } from '@/hooks/useLiveMatches';
import { readSavedCoupon } from '@/lib/cart/savedCoupon';

const send = vi.hoisted(() => vi.fn());
vi.mock('@/components/analytics/AnalyticsTracker', () => ({ sendAnalyticsEvent: send }));

const match: LiveMatchData = {
    homeTeam: 'Real Madrid', awayTeam: 'Getafe', homeScore: 1, awayScore: 0, minute: 34, isHome: true, homeTeamId: 'rm',
    promo: { code: 'MATCHDAY', discountPct: 10, teamIds: ['rm'] },
};
beforeEach(() => {
    sessionStorage.clear();
    send.mockClear();
});

it('guarda el cupón para el pago mientras el equipo juega, y mide la vista y el toque', () => {
    render(<MatchNotice match={match} teamId="rm" />);
    fireEvent.click(screen.getByRole('button', { name: 'Usar cupón' }));
    expect(readSavedCoupon()).toBe('MATCHDAY');
    expect(screen.getByRole('status')).toHaveTextContent('Se aplica al pagar');
    expect(send.mock.calls.map(([type, data]) => [type, data.spot])).toEqual([['matchday_view', 'ficha'], ['matchday_click', 'ficha']]);
});

it('no ofrece el cupón si no aplica a ese equipo', () => {
    const { container } = render(<MatchNotice match={{ ...match, isUpcoming: true, startTime: '7:00 PM', promo: undefined }} teamId="rm" />);
    expect(container).toHaveTextContent('Hoy, 7:00 PM');
    expect(screen.queryByRole('button')).toBeNull();
});
