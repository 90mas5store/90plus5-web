'use client';

import { useLoaded } from '@/hooks/useLoaded';
import { createClient } from '@/lib/supabase/client';
import type { CatalogProduct } from '@/lib/products/editor/catalogList';

export interface CatalogOption {
    id: string;
    name: string;
}

interface ProductListData {
    products: CatalogProduct[];
    categories: CatalogOption[];
    leagues: CatalogOption[];
}

const one = <T,>(value: T | T[] | null): T | null => (Array.isArray(value) ? value[0] ?? null : value);

const PRODUCT_FIELDS = `id, slug, name, image_url, active, featured, sort_order, category_id, league_id, season, gender, trending_until,
    teams (name), brands (name), product_variants (price, active)`;

type Row = Record<string, any>;

function toProduct(row: Row, nameOf: (id: string | null) => string | null): CatalogProduct {
    const variants: { price: number | null; active: boolean | null }[] = row.product_variants ?? [];
    const onSale = variants.filter(({ active }) => active !== false);
    const prices = (onSale.length > 0 ? onSale : variants).map(({ price }) => Number(price) || 0);
    return {
        id: row.id,
        slug: row.slug || null,
        name: row.name || 'Sin nombre',
        image: row.image_url || null,
        price: prices.length > 0 ? Math.min(...prices) : 0,
        team: one<Row>(row.teams)?.name ?? null,
        brand: one<Row>(row.brands)?.name ?? null,
        leagueId: row.league_id,
        league: nameOf(row.league_id),
        categoryId: row.category_id,
        category: nameOf(row.category_id),
        season: row.season || null,
        gender: row.gender || null,
        active: row.active !== false,
        featured: Boolean(row.featured),
        sortOrder: row.sort_order ?? 0,
        trendingUntil: row.trending_until || null,
    };
}

async function loadProducts(): Promise<ProductListData> {
    const supabase = createClient();
    const names = (table: 'leagues' | 'categories') => supabase.from(table).select('id, name').is('deleted_at', null).order('name');
    const [leagues, categories, products] = await Promise.all([
        names('leagues'),
        names('categories'),
        supabase.from('products').select(PRODUCT_FIELDS).is('deleted_at', null).order('created_at', { ascending: false }),
    ]);
    const error = leagues.error ?? categories.error ?? products.error;
    if (error) throw error;
    const byId = new Map<string, string>([...(leagues.data ?? []), ...(categories.data ?? [])].map(({ id, name }: CatalogOption) => [id, name]));
    return {
        leagues: leagues.data ?? [],
        categories: categories.data ?? [],
        products: (products.data ?? []).map((row: Row) => toProduct(row, (id) => byId.get(id) ?? null)),
    };
}

/** Todos los productos con el nombre de su equipo, liga y categoría. */
export function useProductList() {
    const { data, setData, state, load } = useLoaded(loadProducts);

    /** Cambia un producto ya cargado; con `null`, sale de la lista. */
    const patch = (id: string, change: Partial<CatalogProduct> | null) =>
        setData((current) =>
            current && {
                ...current,
                products: change ? current.products.map((product) => (product.id === id ? { ...product, ...change } : product)) : current.products.filter((product) => product.id !== id),
            },
        );

    return { data, failed: state === 'failed', load, patch };
}
