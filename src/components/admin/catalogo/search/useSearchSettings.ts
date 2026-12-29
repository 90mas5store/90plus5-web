'use client';

import { useCallback, useEffect, useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';
import { resetSearchCatalogMemoryCache } from '@/hooks/useSearchCatalog';
import { clearProductCache, getCatalog, getConfig, getSearchablePlayers, type SearchablePlayer } from '@/lib/api';
import { DEFAULT_SEARCH_SETTINGS, type SearchSettingsConfig } from '@/lib/search/searchSettingsTypes';
import type { Category, League, Product } from '@/lib/types';

const ENDPOINT = '/api/admin/settings/search';

export interface SearchCatalogData {
    products: Product[];
    categories: Category[];
    leagues: League[];
    players: SearchablePlayer[];
}

/** Reglas del buscador de la tienda. Cada cambio se guarda al confirmarlo. */
export function useSearchSettings() {
    const toast = useToastMessage();
    const [settings, setSettings] = useState<SearchSettingsConfig | null>(null);
    const [catalog, setCatalog] = useState<SearchCatalogData | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let mounted = true;
        fetch(ENDPOINT)
            .then(async (response) => {
                // Sin las reglas guardadas no se muestra nada: guardar encima las borraría
                if (!response.ok) throw new Error(String(response.status));
                const data = (await response.json()) as Partial<SearchSettingsConfig>;
                if (mounted) setSettings({ ...DEFAULT_SEARCH_SETTINGS, ...data });
            })
            .catch(() => mounted && setFailed(true));
        Promise.all([getCatalog(), getConfig(), getSearchablePlayers().catch(() => [])])
            .then(([products, config, players]) => {
                if (mounted) setCatalog({ products, categories: config?.categorias ?? [], leagues: config?.ligas ?? [], players });
            })
            .catch((error) => console.error('[buscador]', error));
        return () => {
            mounted = false;
        };
    }, []);

    const save = useCallback(
        async (next: SearchSettingsConfig, message: string) => {
            setSaving(true);
            try {
                const response = await fetch(ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ aliases: next.aliases, synonyms: next.synonyms, quickChips: next.quickChips }),
                });
                if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error);
                setSettings(next);
                clearProductCache('config');
                resetSearchCatalogMemoryCache();
                toast.success(message);
                return true;
            } catch (error) {
                toast.error((error instanceof Error && error.message) || 'No se pudo guardar');
                return false;
            } finally {
                setSaving(false);
            }
        },
        [toast]
    );

    return { settings, catalog, failed, saving, save };
}
