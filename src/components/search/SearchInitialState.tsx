import type { ReactNode } from 'react';
import { Clock, X } from 'lucide-react';
import TeamLogo from '@/components/TeamLogo';
import SearchLink from '@/components/search/SearchLink';
import type { SearchSession } from '@/hooks/useSearchSession';
import { buildCatalogHref } from '@/lib/seo/catalogRoutes';

const MAX_RECENT_SHOWN = 4;
const CHIP =
    'inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/[0.06] px-3.5 text-sm text-neutral-200 transition-colors hover:bg-white/[0.12] hover:text-white';

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section aria-label={title} className="px-4 py-3">
            <div className="flex min-h-11 items-center justify-between">
                <h2 className="text-sm font-semibold text-neutral-400">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    );
}

/** Antes de escribir: lo último que buscó, los equipos con más modelos y los accesos que el dueño elige en el admin. */
export default function SearchInitialState({ search }: { search: SearchSession }) {
    const { recentSearches, topClubs, quickChips, open, write, removeSearch, clearSearches } = search;

    return (
        <div className="divide-y divide-white/[0.06]">
            {recentSearches.length > 0 && (
                <Section
                    title="Tus últimas búsquedas"
                    action={
                        <button type="button" onClick={clearSearches} className="min-h-11 cursor-pointer px-2 text-sm text-neutral-400 transition-colors hover:text-white">
                            Borrar
                        </button>
                    }
                >
                    <ul>
                        {recentSearches.slice(0, MAX_RECENT_SHOWN).map((term) => (
                            <li key={term} className="flex items-center">
                                <button
                                    type="button"
                                    onClick={() => write(term)}
                                    className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left text-sm text-neutral-200 transition-colors hover:text-white"
                                >
                                    <Clock className="h-4 w-4 shrink-0 text-neutral-500" />
                                    <span className="truncate">{term}</span>
                                </button>
                                <button
                                    type="button"
                                    aria-label={`Quitar "${term}" de tus búsquedas`}
                                    onClick={() => removeSearch(term)}
                                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-neutral-500 transition-colors hover:text-white"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </Section>
            )}

            {topClubs.length > 0 && (
                <Section title="Equipos con más modelos">
                    <div className="flex flex-wrap gap-2">
                        {topClubs.map((club) => (
                            <SearchLink key={club.name} href={buildCatalogHref({ query: club.query })} onOpen={open} className={CHIP}>
                                <TeamLogo src={club.logoUrl} alt="" size={20} className="h-5 w-5 shrink-0 object-contain" />
                                {club.name}
                            </SearchLink>
                        ))}
                    </div>
                </Section>
            )}

            {quickChips.length > 0 && (
                <Section title="Accesos rápidos">
                    <div className="flex flex-wrap gap-2">
                        {quickChips.map((chip) => (
                            <SearchLink key={chip.id || chip.label} href={chip.href || buildCatalogHref({ query: chip.query })} onOpen={open} className={CHIP}>
                                {chip.label}
                            </SearchLink>
                        ))}
                    </div>
                </Section>
            )}
        </div>
    );
}
