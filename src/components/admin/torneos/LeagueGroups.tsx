import { ChevronDown } from 'lucide-react';
import { LEAGUE_CATEGORIES } from '@/lib/config/leagueCategories';
import LeagueRow from './LeagueRow';
import type { TorneosManager } from './useTorneosManager';

/** Los torneos que ya se siguen, por tipo. Cada grupo se abre al tocarlo. */
export default function LeagueGroups({ manager }: { manager: TorneosManager }) {
    return (
        <div className="divide-y divide-white/[0.06]">
            {LEAGUE_CATEGORIES.map((category) => {
                const leagues = manager.followed.filter((league) => league.category === category);
                if (leagues.length === 0) return null;
                return (
                    <details key={category} className="group">
                        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                            <span className="text-sm font-bold text-white">
                                {category}
                                <span className="font-normal text-neutral-400">
                                    {' '}
                                    · {leagues.filter(({ slug }) => manager.isOn(slug)).length} de {leagues.length} encendidos
                                </span>
                            </span>
                            <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                        </summary>
                        <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                            {leagues.map((league) => (
                                <LeagueRow key={league.slug} league={league} manager={manager} />
                            ))}
                        </ul>
                    </details>
                );
            })}
        </div>
    );
}
