import type { AdminPatch, AdminSize, AdminVariant, CatalogItem } from '@/types/adminProduct';
import { sanitizeSlugPart } from '@/lib/utils/slug';
import { EMPTY_DRAFT, EMPTY_FORM, type ProductDraft } from './productDraft';
import { isOptionSelected, isShoeCategory, matchAudience, setAllOptions, sizeOptionsFor, type SizeAudience } from './sizeOptions';
import { typicalPrice, type PricedVersion } from './typicalPrice';

/** Lo que hace falta de los catálogos para completar un producto solo. */
export interface DraftCatalogs {
    categories: CatalogItem[];
    brands: CatalogItem[];
    allSizes: AdminSize[];
    allPatches: AdminPatch[];
    prices: PricedVersion[];
}

const SHIRT_VERSION = 'Fan';
const SHOE_VERSION = 'Estandar';

let created = 0;
const newTempId = (prefix: string) => `${prefix}-${++created}`;

const audienceOf = ({ formData }: ProductDraft, { categories }: DraftCatalogs): SizeAudience => ({
    categoryId: formData.category_id,
    categories,
    gender: formData.gender,
});

export function isShoeDraft({ formData }: ProductDraft, categories: CatalogItem[]): boolean {
    return isShoeCategory(categories.find((c) => c.id === formData.category_id));
}

/** Versión nueva con el precio al que se vende hoy y todas las tallas del público. */
export function newVariant(version: string, draft: ProductDraft, catalogs: DraftCatalogs): AdminVariant {
    const audience = audienceOf(draft, catalogs);
    return {
        tempId: newTempId('nueva'),
        version,
        ...typicalPrice(catalogs.prices, version, audience.categoryId),
        active: true,
        original_price: 0,
        active_original_price: false,
        sizeIds: setAllOptions(sizeOptionsFor(catalogs.allSizes, audience), true, new Set(), catalogs.allSizes),
    };
}

/** Producto en blanco con la versión más vendida ya puesta. */
export function startDraft(catalogs: DraftCatalogs): ProductDraft {
    return { ...EMPTY_DRAFT, formData: { ...EMPTY_FORM }, variants: [newVariant(SHIRT_VERSION, EMPTY_DRAFT, catalogs)] };
}

/** El mismo modelo en otro color: se conserva todo menos el color y sus fotos. */
export function cloneAsNewColor(source: ProductDraft, brands: CatalogItem[]): ProductDraft {
    return {
        ...source,
        formData: {
            ...source.formData,
            slug: '',
            image_url: '',
            featured: false,
            sort_order: 0,
            model_group: source.formData.model_group.trim() || suggestModelGroup(source, brands),
            color_name: '',
            color_hex: '',
        },
        variants: source.variants
            .filter((v) => v.active)
            .map((v) => ({ ...v, id: undefined, sold: false, tempId: newTempId('copia') })),
        productImages: [],
    };
}

/** Nombre interno que une los colores de un mismo modelo. */
export function suggestModelGroup({ formData }: ProductDraft, brands: CatalogItem[]): string {
    const brand = brands.find((b) => b.id === formData.brand_id)?.name ?? '';
    return formData.name.trim() ? sanitizeSlugPart(`${brand} ${formData.name}`.trim()) : '';
}

const patchesOfLeague = (patches: AdminPatch[], leagueId: string) => patches.filter((p) => p.competition_id === leagueId).map((p) => p.id);

/**
 * Cambia el equipo y pone su liga y los parches de esa liga. Si la liga ya estaba elegida no se tocan.
 * Los jugadores del equipo anterior siempre se quitan. `replaced` avisa cuando se cambió algo que ya estaba puesto.
 */
export function chooseTeam(draft: ProductDraft, team: CatalogItem | null, patches: AdminPatch[]): { draft: ProductDraft; replaced: boolean } {
    if ((team?.id ?? '') === draft.formData.team_id) return { draft, replaced: false };

    const leagueId = team?.league_id ?? '';
    const newLeague = Boolean(leagueId) && !draft.selectedLeagues.has(leagueId);
    const next: ProductDraft = {
        ...draft,
        formData: { ...draft.formData, team_id: team?.id ?? '', league_id: leagueId || draft.formData.league_id },
        selectedPlayerIds: new Set(),
        selectedLeagues: newLeague ? new Set([leagueId]) : draft.selectedLeagues,
        productPatches: newLeague ? new Set(patchesOfLeague(patches, leagueId)) : draft.productPatches,
    };
    const replaced = draft.selectedPlayerIds.size > 0 || (newLeague && draft.selectedLeagues.size + draft.productPatches.size > 0);
    return { draft: next, replaced };
}

/** Vuelve a dejar el equipo y lo que dependía de él como estaban, sin tocar lo demás. */
export function restoreTeam(draft: ProductDraft, before: ProductDraft): ProductDraft {
    return {
        ...draft,
        formData: { ...draft.formData, team_id: before.formData.team_id, league_id: before.formData.league_id },
        selectedLeagues: before.selectedLeagues,
        productPatches: before.productPatches,
        selectedPlayerIds: before.selectedPlayerIds,
    };
}

/** Agrega o quita una competición. Al agregarla también entran sus parches. */
export function toggleLeague(draft: ProductDraft, leagueId: string, patches: AdminPatch[]): ProductDraft {
    const leagues = toggleId(draft.selectedLeagues, leagueId);
    if (!leagues.has(leagueId)) return { ...draft, selectedLeagues: leagues };
    return {
        ...draft,
        selectedLeagues: leagues,
        productPatches: new Set([...draft.productPatches, ...patchesOfLeague(patches, leagueId)]),
    };
}

export function toggleId(ids: ReadonlySet<string>, id: string): Set<string> {
    const next = new Set(ids);
    if (!next.delete(id)) next.add(id);
    return next;
}

/**
 * Producto nuevo al que le cambian la categoría o el público: tallas y precios sugeridos se acomodan solos.
 * Un precio que ya se escribió a mano se respeta.
 */
export function adaptNewDraft(before: ProductDraft, next: ProductDraft, catalogs: DraftCatalogs): ProductDraft {
    const wasShoe = isShoeDraft(before, catalogs.categories);
    const isShoe = isShoeDraft(next, catalogs.categories);
    if (wasShoe !== isShoe) {
        const base: ProductDraft = isShoe
            ? {
                  ...next,
                  formData: { ...next.formData, allows_customization: false, team_id: '', league_id: '', season: '' },
                  selectedLeagues: new Set(),
                  productPatches: new Set(),
                  selectedPlayerIds: new Set(),
              }
            : { ...next, formData: { ...next.formData, allows_customization: true, model_group: '' } };
        return { ...base, variants: [newVariant(isShoe ? SHOE_VERSION : SHIRT_VERSION, base, catalogs)] };
    }

    const oldOptions = sizeOptionsFor(catalogs.allSizes, audienceOf(before, catalogs));
    const options = sizeOptionsFor(catalogs.allSizes, audienceOf(next, catalogs));
    const hadAll = (sizeIds: ReadonlySet<string>) => oldOptions.every((o) => isOptionSelected(o, sizeIds, catalogs.allSizes));
    return {
        ...next,
        variants: next.variants.map((variant) => {
            const old = typicalPrice(catalogs.prices, variant.version, before.formData.category_id);
            const now = typicalPrice(catalogs.prices, variant.version, next.formData.category_id);
            return {
                ...variant,
                price: variant.price === old.price ? now.price : variant.price,
                cost: variant.cost === old.cost ? now.cost : variant.cost,
                sizeIds: hadAll(variant.sizeIds)
                    ? setAllOptions(options, true, new Set(), catalogs.allSizes)
                    : matchAudience(options, variant.sizeIds, catalogs.allSizes),
            };
        }),
    };
}
