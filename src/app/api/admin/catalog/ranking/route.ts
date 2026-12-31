import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { refreshStore } from '@/lib/cache/refreshStore';
import { createAdminClient } from '@/lib/supabase/admin';
import { CATALOG_RANKING_KEY, catalogRankingSchema } from '@/lib/config/catalogRanking';
import {
    CATALOG_RANKING_TAG,
    getCatalogRanking,
    requireCatalogRanking,
    resolvePriorityTeamIds,
} from '@/lib/catalog/ranking.server';

export const dynamic = 'force-dynamic';

const PREVIEW_SIZE = 12;

/** Equipos con productos a la venta, los prioritarios y los primeros lugares del catálogo. */
export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const [settings, ranking, products] = await Promise.all([
            requireCatalogRanking(),
            getCatalogRanking(),
            createAdminClient().from('products').select('id, name, season, team_id, teams(name)').eq('active', true),
        ]);
        if (products.error) throw products.error;

        const rows = (products.data ?? []).map((row) => ({
            id: row.id as string,
            name: row.name as string,
            season: row.season as string | null,
            teamId: row.team_id as string | null,
            team: ((Array.isArray(row.teams) ? row.teams[0] : row.teams) as { name?: string } | null)?.name ?? null,
        }));
        const byId = new Map(rows.map((row) => [row.id, row]));
        const teams = new Map(rows.filter((row) => row.teamId && row.team).map((row) => [row.teamId!, row.team!]));

        return NextResponse.json({
            priorityTeamIds: (await resolvePriorityTeamIds(settings)).filter((id) => teams.has(id)),
            teams: [...teams].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'es')),
            preview: ranking
                .map((id) => byId.get(id))
                .filter((row) => row !== undefined)
                .slice(0, PREVIEW_SIZE),
        });
    } catch (error) {
        console.error('[admin/catalog/ranking GET]', error);
        return NextResponse.json({ error: 'No se pudo cargar el orden del catálogo' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = catalogRankingSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }, { status: 400 });
    }

    const { error } = await createAdminClient()
        .from('store_settings')
        .upsert(
            {
                key: CATALOG_RANKING_KEY,
                value: parsed.data,
                description: 'Equipos prioritarios en el orden "Relevancia" del catálogo',
                updated_at: new Date().toISOString(),
            },
            { onConflict: 'key' }
        );
    if (error) {
        console.error('[admin/catalog/ranking POST]', error);
        return NextResponse.json({ error: 'No se pudo guardar el orden del catálogo' }, { status: 500 });
    }

    // expire: 0 → la próxima visita ya calcula el orden nuevo
    revalidateTag(CATALOG_RANKING_TAG, { expire: 0 });
    await refreshStore();
    return NextResponse.json({ success: true });
}
