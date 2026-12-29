'use client';

import { useMemo, useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import SearchInput from '@/components/admin/ui/SearchInput';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { HINT } from '@/components/admin/ui/styles';
import { buildSearchIndex, searchCatalog } from '@/lib/search/searchEngine';
import type { SearchSettingsConfig } from '@/lib/search/searchSettingsTypes';
import type { SearchCatalogData } from './useSearchSettings';

const LIMITS = { productLimit: 5, categoryLimit: 2, leagueLimit: 2, playerLimit: 2 };

/** Lo mismo que vería el cliente al buscar eso en la tienda. */
export default function SearchTester({ catalog, settings }: { catalog: SearchCatalogData | null; settings: SearchSettingsConfig }) {
    const [query, setQuery] = useState('');
    const index = useMemo(
        () => catalog && buildSearchIndex({ ...catalog, aliases: settings.aliases, synonyms: settings.synonyms }),
        [catalog, settings]
    );
    const result = index && query.trim().length >= 2 ? searchCatalog(index, query, LIMITS) : null;
    const summary =
        result &&
        [
            result.meta.matchQuality === 'empty' ? 'No encuentra nada: el cliente ve el botón de WhatsApp' : `${result.totalProducts} productos`,
            result.meta.matchQuality === 'partial' && 'ninguno tiene todas las palabras',
            ...result.meta.correctedTerms.map(({ from, to }) => `«${from}» lo tomó como «${to}»`),
        ]
            .filter(Boolean)
            .join(' · ');

    return (
        <section className={CARD}>
            <SectionHeader title="Probar el buscador" description="Escribí como escribiría un cliente." />
            <SearchInput value={query} onChange={setQuery} placeholder={catalog ? 'Ej: camisa del motagua' : 'Cargando el catálogo…'} />
            {result && (
                <div role="status" className="mt-3">
                    <p className={HINT}>{summary}</p>
                    <ul className="mt-1 divide-y divide-white/[0.06]">
                        {result.products.map(({ product }) => (
                            <ListRow key={product.id} title={product.modelo} details={[product.equipo]} image={product.imagen} fit="cover" />
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}
