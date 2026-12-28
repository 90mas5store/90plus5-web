import type { SupabaseClient } from '@supabase/supabase-js';
import { CLOSING_PRODUCTS, type AlertModel } from '@/lib/config/customerAlerts';

const NEWEST_POOL = 40;

const activeModels = (db: SupabaseClient) =>
    db.from('products').select('id, name, slug, image_url, teams!inner (name)').eq('active', true).is('deleted_at', null);

function rows({ data, error }: { data: unknown; error: { message: string } | null }): AlertModel[] {
    if (error) throw new Error(error.message);
    return data as AlertModel[];
}

/** Los que escogió el admin, en su orden. Los que ya no se venden no salen. */
export async function getChosenModels(db: SupabaseClient, ids: string[]): Promise<AlertModel[]> {
    if (ids.length === 0) return [];
    const byId = new Map(rows(await activeModels(db).in('id', ids)).map((model) => [model.id, model]));
    return ids.flatMap((id) => byId.get(id) ?? []);
}

/** Los más nuevos, uno por equipo mientras alcance, para que no salga todo de uno solo. */
export async function getNewestModels(db: SupabaseClient): Promise<AlertModel[]> {
    const newest = rows(await activeModels(db).order('created_at', { ascending: false }).limit(NEWEST_POOL));
    const seen = new Set<string | undefined>();
    const firsts = newest.filter(({ teams }) => !seen.has(teams?.name) && seen.add(teams?.name));
    return [...new Set([...firsts, ...newest])].slice(0, CLOSING_PRODUCTS);
}
