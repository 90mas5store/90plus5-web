'use client';

import { useCallback, useEffect, useId, useState, type ChangeEvent, type FormEvent, type RefObject } from 'react';
import { useRouter } from 'next/navigation';
import { triggerHaptic } from '@/components/header/haptics';
import { currentHref, leaveOverlay } from '@/lib/navigation/internalHistory';
import { startNavigationProgress } from '@/lib/navigation/progress';
import { buildCatalogHref } from '@/lib/seo/catalogRoutes';
import { useListboxNavigation } from './useListboxNavigation';
import { trackSearchAnalytics, useRecentSearches } from './useRecentSearches';
import { useSearchCatalog } from './useSearchCatalog';

export const MIN_QUERY_LENGTH = 2;
/** Una búsqueda sin éxito se anota cuando el cliente deja de escribir. */
const MISS_MIN_LENGTH = 3;
const MISS_PAUSE_MS = 1200;

interface SearchSessionOptions {
    value: string;
    onChange: (value: string) => void;
    onClose: () => void;
    inputRef: RefObject<HTMLInputElement | null>;
    /** Panel donde están las opciones que recorre el teclado */
    resultsRef: RefObject<HTMLDivElement | null>;
}

/** Todo lo que hace el buscador mientras está abierto. Es el mismo en teléfono y en PC. */
export function useSearchSession({ value, onChange, onClose, inputRef, resultsRef }: SearchSessionOptions) {
    const router = useRouter();
    const listId = useId();
    const catalog = useSearchCatalog(value);
    const { recentSearches, saveSearch, removeSearch, clearSearches } = useRecentSearches();
    const { activeId, onKeyDown } = useListboxNavigation(resultsRef, value);

    const { results, totalProductMatches, searchMeta, isLoaded } = catalog;
    const query = value.trim();
    const hasQuery = query.length >= MIN_QUERY_LENGTH;
    const hasResults = hasQuery && results.length > 0;
    const isPartial = hasResults && searchMeta.matchQuality === 'partial';
    const searchHref = buildCatalogHref({ query });

    /** Al reabrir se muestra la búsqueda de la página: esa ya se contó. */
    const [initialQuery] = useState(query);

    const isMiss = hasQuery && isLoaded && (!hasResults || isPartial);
    useEffect(() => {
        if (!isMiss || query.length < MISS_MIN_LENGTH || query === initialQuery) return;
        const timer = setTimeout(() => {
            trackSearchAnalytics(query, totalProductMatches, {
                exactMatch: false,
                unmatchedTokens: searchMeta.unmatchedCatalogTokens,
            });
        }, MISS_PAUSE_MS);
        return () => clearTimeout(timer);
    }, [isMiss, query, initialQuery, totalProductMatches, searchMeta]);

    /** Va a una página. Si salió de una búsqueda, guarda lo que el cliente escribió, no lo que tocó. */
    const open = useCallback(
        (href: string) => {
            triggerHaptic(12);
            if (hasQuery && query !== initialQuery) {
                saveSearch(query, totalProductMatches || results.length, {
                    exactMatch: searchMeta.matchQuality === 'exact',
                    unmatchedTokens: searchMeta.unmatchedCatalogTokens,
                });
            }
            if (href === currentHref()) {
                onClose();
                return;
            }
            const navigate = leaveOverlay() ? router.replace : router.push;
            onClose();
            startNavigationProgress();
            navigate(href);
        },
        [hasQuery, query, initialQuery, saveSearch, totalProductMatches, results.length, searchMeta, router, onClose]
    );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (query) open(searchHref);
    };

    const write = (term: string) => {
        triggerHaptic(8);
        onChange(term);
        inputRef.current?.focus();
    };

    return {
        ...catalog,
        query,
        hasQuery,
        hasResults,
        isPartial,
        searchHref,
        listId,
        activeId,
        recentSearches,
        removeSearch,
        clearSearches,
        open,
        submit,
        write,
        inputProps: {
            type: 'text',
            role: 'combobox',
            value,
            onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
            onKeyDown,
            enterKeyHint: 'search',
            autoComplete: 'off',
            autoCorrect: 'off',
            autoCapitalize: 'none',
            spellCheck: false,
            'aria-expanded': hasResults,
            'aria-controls': listId,
            'aria-autocomplete': 'list',
            'aria-activedescendant': activeId ?? undefined,
        } as const,
    };
}

export type SearchSession = ReturnType<typeof useSearchSession>;
