import { unstable_cache } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPublicPaymentInfo } from '@/lib/config/banks.server';
import { FOOTER_LEAGUES, type FooterData, type FooterLink } from '@/lib/config/footer';
import { getStoreIdentity } from '@/lib/helpSettings';
import { entityUrlValue, leaguePathFor } from '@/lib/seo/catalogRoutes';

type Related<T> = T | T[] | null;
const one = <T,>(value: Related<T>) => (Array.isArray(value) ? value[0] : value) ?? null;

interface LeagueRow {
    leagues: Related<{ id: string; name: string; slug: string | null; sort_order: number | null; active: boolean | null }>;
    categories: Related<{ slug: string | null }>;
}

/** Primeras ligas según el orden del admin, solo si tienen modelos a la venta. Se leen una vez por hora. */
const readTopLeagues = unstable_cache(async (): Promise<FooterLink[]> => {
    const { data, error } = await createAdminClient()
        .from('products')
        .select('leagues!league_id(id, name, slug, sort_order, active), categories!category_id(slug)')
        .eq('active', true)
        .is('deleted_at', null)
        .not('league_id', 'is', null);
    // Lanza para que un fallo no quede guardado una hora
    if (error) throw new Error(`No se pudieron leer las ligas: ${error.message}`);

    // Una liga puede estar en varias categorías: se enlaza a la que tiene más modelos
    const found = new Map<string, { label: string; order: number; hrefs: Map<string, number> }>();
    for (const row of (data ?? []) as unknown as LeagueRow[]) {
        const league = one(row.leagues);
        if (!league || league.active === false) continue;
        const entry = found.get(league.id) ?? {
            label: league.name,
            order: league.sort_order ?? Number.MAX_SAFE_INTEGER,
            hrefs: new Map<string, number>(),
        };
        const href = leaguePathFor(entityUrlValue(league), one(row.categories)?.slug);
        entry.hrefs.set(href, (entry.hrefs.get(href) ?? 0) + 1);
        found.set(league.id, entry);
    }
    return Array.from(found.values())
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
        .slice(0, FOOTER_LEAGUES)
        .map(({ label, hrefs }) => ({ label, href: Array.from(hrefs).sort((a, b) => b[1] - a[1])[0][0] }));
}, ['footer-leagues-main-category'], { revalidate: 3600 });

async function getTopLeagues(): Promise<FooterLink[]> {
    try {
        return await readTopLeagues();
    } catch (error) {
        console.error('[footer]', error);
        return [];
    }
}

/** Datos del pie, que está en toda la tienda. */
export async function getFooterData(): Promise<FooterData> {
    const [leagues, payment, identity] = await Promise.all([getTopLeagues(), getPublicPaymentInfo(), getStoreIdentity()]);
    return { leagues, payment, identity };
}
