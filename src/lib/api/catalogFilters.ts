import { supabase } from '../supabase/client';
import { normalizePathSlug, slugifyName } from '../seo/catalogRoutes';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resuelve un slug o UUID de equipo a TODOS los team_id que coincidan (insensible a
 * mayúsculas y cubriendo duplicados en BD o slugs vacíos resueltos por nombre).
 */
export async function resolveTeamIdsBySlugOrId(teamId?: string): Promise<string[]> {
    if (!teamId) return [];
    if (UUID_REGEX.test(teamId)) return [teamId];
    const clean = normalizePathSlug(teamId) || teamId.trim().toLowerCase();
    try {
        const { data } = await supabase
            .from('teams')
            .select('id')
            .ilike('slug', clean)
            .is('deleted_at', null)
            .limit(10);
        if (data && data.length > 0) {
            return data.map((r: { id: string }) => r.id);
        }
        // Fallback por nombre (cubre equipos con slug vacío en BD como "OnCloud")
        const { data: allTeams } = await supabase
            .from('teams')
            .select('id, name, slug')
            .is('deleted_at', null)
            .limit(300);
        const byName = (allTeams || [])
            .filter(
                (t: { id: string; name: string; slug: string | null }) =>
                    normalizePathSlug(t.slug) === clean || slugifyName(t.name) === clean
            )
            .map((t: { id: string }) => t.id);
        return byName.length > 0 ? byName : [teamId];
    } catch {
        return [teamId];
    }
}

export async function resolveTeamSlugOrId(teamId?: string): Promise<string | undefined> {
    const ids = await resolveTeamIdsBySlugOrId(teamId);
    return ids[0];
}

export async function resolveBrandSlugOrId(brandId?: string): Promise<string | undefined> {
    if (!brandId) return undefined;
    if (UUID_REGEX.test(brandId)) return brandId;
    const clean = normalizePathSlug(brandId) || brandId.trim().toLowerCase();
    try {
        const { data } = await supabase
            .from('brands')
            .select('id')
            .ilike('slug', clean)
            .is('deleted_at', null)
            .limit(1);
        if (data && data.length > 0) return data[0].id;
        const { data: byName } = await supabase
            .from('brands')
            .select('id')
            .ilike('name', `%${brandId}%`)
            .is('deleted_at', null)
            .limit(1);
        return byName?.[0]?.id || brandId;
    } catch {
        return brandId;
    }
}

export async function resolveProductIdsByGender(gender: string): Promise<Set<string>> {
    const { data: genderSizes } = await supabase
        .from('sizes')
        .select('id')
        .eq('gender', gender)
        .eq('active', true);

    if (!genderSizes || genderSizes.length === 0) return new Set();
    const sizeIds = genderSizes.map((s: { id: string }) => s.id);

    const { data: variantSizes } = await supabase
        .from('variant_sizes')
        .select('variant_id')
        .in('size_id', sizeIds)
        .eq('active', true);

    if (!variantSizes || variantSizes.length === 0) return new Set();
    const variantIds = [
        ...new Set(variantSizes.map((vs: { variant_id: string }) => vs.variant_id)),
    ];

    const { data: variantProducts } = await supabase
        .from('product_variants')
        .select('product_id')
        .in('id', variantIds)
        .eq('active', true);

    return new Set((variantProducts || []).map((v: { product_id: string }) => v.product_id));
}

export async function resolveProductIdsByVersion(version: string): Promise<Set<string>> {
    const lower = version.toLowerCase();
    const normVersion =
        lower.includes('jugador') || lower.includes('player')
            ? 'Player'
            : lower.includes('fan') || lower.includes('aficionado')
            ? 'Fan'
            : version;

    const { data } = await supabase
        .from('product_variants')
        .select('product_id')
        .eq('version', normVersion)
        .eq('active', true);

    return new Set((data || []).map((v: { product_id: string }) => v.product_id));
}

export async function resolveProductIdsBySizeLabel(sizeLabel: string): Promise<Set<string>> {
    const target = sizeLabel.trim();
    if (!target) return new Set();

    const { data: activeSizes } = await supabase
        .from('sizes')
        .select('id, label')
        .eq('active', true);

    if (!activeSizes || activeSizes.length === 0) return new Set();

    const { convertShoeSizeLabel } = await import('@/lib/utils/shoeSizes');
    const targetConv = convertShoeSizeLabel(target, 'US');
    const matchingSizeIds = activeSizes
        .filter((s: { id: string; label: string }) => {
            const raw = s.label.trim();
            if (raw.toLowerCase() === target.toLowerCase()) return true;
            if (targetConv.isShoeNumeric) {
                const sConv = convertShoeSizeLabel(raw, 'US');
                if (
                    sConv.isShoeNumeric &&
                    (sConv.usLabel.toLowerCase() === targetConv.usLabel.toLowerCase() ||
                        sConv.euLabel.toLowerCase() === targetConv.euLabel.toLowerCase())
                ) {
                    return true;
                }
            }
            return false;
        })
        .map((s: { id: string }) => s.id);

    if (matchingSizeIds.length === 0) return new Set();

    const { data: variantSizes } = await supabase
        .from('variant_sizes')
        .select('variant_id')
        .in('size_id', matchingSizeIds)
        .eq('active', true);

    if (!variantSizes || variantSizes.length === 0) return new Set();
    const variantIds = [
        ...new Set(variantSizes.map((vs: { variant_id: string }) => vs.variant_id)),
    ];

    const { data: variantProducts } = await supabase
        .from('product_variants')
        .select('product_id')
        .in('id', variantIds)
        .eq('active', true);

    return new Set((variantProducts || []).map((v: { product_id: string }) => v.product_id));
}
