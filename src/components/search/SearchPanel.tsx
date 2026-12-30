'use client';

import { useState, type ReactNode, type RefObject } from 'react';
import { ArrowRight, Info, MessageCircle } from 'lucide-react';
import SearchClubHero from '@/components/search/SearchClubHero';
import SearchFilterTabs, { type SearchFilter } from '@/components/search/SearchFilterTabs';
import SearchInitialState from '@/components/search/SearchInitialState';
import SearchLink from '@/components/search/SearchLink';
import SearchNoResults from '@/components/search/SearchNoResults';
import CategoryResultItem from '@/components/search/items/CategoryResultItem';
import PlayerResultItem from '@/components/search/items/PlayerResultItem';
import ProductResultItem from '@/components/search/items/ProductResultItem';
import type { SearchSession } from '@/hooks/useSearchSession';
import { BUSINESS_LOGIC } from '@/lib/constants';
import { partialMatchMessage } from '@/lib/search/partialMatch';
import { normalizeSearchText } from '@/lib/search/textUtils';
import { buttonClass } from '@/lib/ui/button';
import type { SearchResult } from '@/types/search';

function Group({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div role="group" aria-label={title} className="px-3 pb-1 pt-3">
            <p aria-hidden="true" className="px-3 pb-1 text-sm font-semibold text-neutral-400">{title}</p>
            {children}
        </div>
    );
}

function Skeleton() {
    return (
        <div className="space-y-2 p-4">
            <p className="text-sm text-neutral-400">Buscando…</p>
            {[1, 2, 3].map((row) => (
                <div key={row} className="h-16 animate-pulse rounded-xl bg-white/[0.04]" />
            ))}
        </div>
    );
}

/** Contenido del buscador: sugerencias antes de escribir y resultados después. */
export default function SearchPanel({ search, panelRef }: { search: SearchSession; panelRef: RefObject<HTMLDivElement | null> }) {
    const { query, results, totalProductMatches, searchMeta, matchedClub, clubIsNamed, hasQuery, hasResults, isPartial, isLoaded, listId, activeId, open } = search;

    // Al cambiar la búsqueda se vuelve a ver todo
    const [chosen, setChosen] = useState<{ query: string; filter: SearchFilter }>({ query, filter: 'all' });
    const filter = chosen.query === query ? chosen.filter : 'all';

    const ofType = (type: SearchResult['type']) => results.filter((result) => result.type === type);
    const visible = (type: SearchResult['type']) => (filter === 'all' || filter === type ? ofType(type) : []);
    const counts = {
        player: ofType('player').length,
        category: ofType('category').length,
        league: ofType('league').length,
        product: totalProductMatches,
    };

    const row = (item: SearchResult) => {
        const optionId = `${listId}-${item.id}`;
        return { item, query, optionId, isActive: activeId === optionId, onOpen: open };
    };

    const players = visible('player');
    const products = visible('product');
    const pages = [...visible('category'), ...visible('league')];
    // Si el cliente nombró un equipo quiere sus camisas: una liga que solo se le parece va después
    const isExactPage = pages.some((page) => normalizeSearchText(page.title) === normalizeSearchText(query));
    const pagesFirst = !clubIsNamed || isExactPage;

    const allId = `${listId}-all`;
    const corrections = isPartial ? [] : searchMeta.correctedTerms;
    const showClub = matchedClub?.count && matchedClub.count !== totalProductMatches && (clubIsNamed || counts.player === 0);
    const whatsappUrl = `https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `¡Hola 90+5 Store! Busqué "${query}" en la tienda online y no vi esa variante exacta. ¿Me confirman si la pueden traer bajo pedido?`
    )}`;

    const pagesGroup = pages.length > 0 && (
        <Group title="Categorías y ligas">
            {pages.map((item) => <CategoryResultItem key={item.id} {...row(item)} />)}
        </Group>
    );

    return (
        <div
            ref={panelRef}
            className="h-full overflow-y-auto overscroll-contain md:h-auto md:max-h-[min(70vh,600px)]"
        >
            <p role="status" className="sr-only">
                {hasQuery && isLoaded &&
                    (hasResults
                        ? `${totalProductMatches} ${totalProductMatches === 1 ? 'modelo' : 'modelos'} para ${query}`
                        : `Sin resultados para ${query}`)}
            </p>

            {!hasQuery && <SearchInitialState search={search} />}
            {hasQuery && !hasResults && !isLoaded && <Skeleton />}
            {hasQuery && !hasResults && isLoaded && <SearchNoResults query={query} topClubs={search.topClubs} onOpen={open} />}

            {hasResults && (
                <div className="divide-y divide-white/[0.06]">
                    {isPartial && (
                        <div className="space-y-3 px-4 py-3">
                            <p className="flex items-start gap-2 text-sm leading-snug text-neutral-300">
                                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                                {partialMatchMessage(searchMeta, query)}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'md')}>
                                    <MessageCircle className="h-4 w-4" />
                                    Pedir por encargo
                                </a>
                                {searchMeta.suggestedAlternative && (
                                    <SearchLink href={searchMeta.suggestedAlternative.href} onOpen={open} className={buttonClass('secondary', 'md')}>
                                        {searchMeta.suggestedAlternative.label}
                                    </SearchLink>
                                )}
                            </div>
                        </div>
                    )}
                    {corrections.length > 0 && (
                        <p className="px-6 py-3 text-sm text-neutral-400">
                            Mostrando resultados para <strong className="text-white">{corrections.map(({ to }) => to).join(', ')}</strong>
                        </p>
                    )}

                    <SearchFilterTabs active={filter} counts={counts} onSelect={(next) => setChosen({ query, filter: next })} />
                    {showClub && filter === 'all' && <SearchClubHero club={matchedClub} onOpen={open} />}

                    <div id={listId} role="listbox" aria-label="Resultados de la búsqueda">
                        {players.length > 0 && (
                            <Group title="Jugadores">
                                {players.map((item) => <PlayerResultItem key={item.id} {...row(item)} />)}
                            </Group>
                        )}
                        {pagesFirst && pagesGroup}
                        {products.length > 0 && (
                            <Group title="Productos">
                                {products.map((item) => <ProductResultItem key={item.id} {...row(item)} />)}
                            </Group>
                        )}
                        {!pagesFirst && pagesGroup}

                        <div className="p-4">
                            <SearchLink
                                href={search.searchHref}
                                onOpen={open}
                                role="option"
                                id={allId}
                                aria-selected={activeId === allId}
                                tabIndex={-1}
                                className={buttonClass('primary', 'md', `w-full ${activeId === allId ? 'ring-2 ring-white/50 ring-offset-2 ring-offset-black' : ''}`)}
                            >
                                {totalProductMatches > 1 ? `Ver los ${totalProductMatches} resultados` : 'Ver en el catálogo'}
                                <ArrowRight className="h-4 w-4" />
                            </SearchLink>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
