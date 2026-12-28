'use client';

import { useEffect } from 'react';
import { Check } from 'lucide-react';
import { useClientValue } from '@/hooks/useClientValue';
import type { LiveMatchData } from '@/hooks/useLiveMatches';
import { trackMatchday } from '@/lib/analytics/matchday';
import { readSavedCoupon, saveCoupon, subscribeToSavedCoupon } from '@/lib/cart/savedCoupon';
import { isLiveMatch } from '@/lib/live-matches/matchQueue';
import { matchStatusText, matchTeams, promoForTeam } from '@/lib/live-matches/matchText';
import { buttonClass } from '@/lib/ui/button';

/** El equipo de esta camisa juega hoy: lo dice en una línea y, si el cupón vale ahora, deja usarlo. */
export default function MatchNotice({ match, teamId }: { match: LiveMatchData; teamId: string }) {
    const savedCoupon = useClientValue(readSavedCoupon, '', subscribeToSavedCoupon);
    const { home, away } = matchTeams(match);
    const isLive = isLiveMatch(match);
    const promo = promoForTeam(match, teamId);
    const hasPromo = Boolean(promo);

    useEffect(() => {
        trackMatchday('view', 'ficha', { teamId, promo: hasPromo });
    }, [teamId, hasPromo]);

    return (
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3 text-sm">
            <div className="min-w-0">
                <p className="font-bold text-white">
                    {isLive && <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-red-500 align-middle" />}
                    {home.name} <span className="tabular-nums text-neutral-300">{isLive ? `${match.homeScore}-${match.awayScore}` : 'vs'}</span> {away.name}
                    {' '}
                    <span className="whitespace-nowrap font-medium text-neutral-400">· {matchStatusText(match)}</span>
                </p>
                {promo && (
                    <p className="mt-0.5 text-neutral-300">
                        {promo.discountPct}% de descuento mientras juega, con el código {promo.code}
                    </p>
                )}
            </div>
            {promo &&
                (savedCoupon === promo.code ? (
                    <p role="status" className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-emerald-400">
                        <Check className="h-4 w-4" aria-hidden="true" /> Se aplica al pagar
                    </p>
                ) : (
                    <button
                        type="button"
                        onClick={() => {
                            saveCoupon(promo.code);
                            trackMatchday('click', 'ficha', { teamId, action: 'cupon' });
                        }}
                        className={buttonClass('secondary', 'sm', 'min-h-11 shrink-0')}
                    >
                        Usar cupón
                    </button>
                ))}
        </div>
    );
}
