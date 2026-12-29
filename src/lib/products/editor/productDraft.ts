import type { AdminPlayer, AdminProductFormData, AdminVariant, DraftImage } from '@/types/adminProduct';
import { formatVersionLabel } from '@/lib/products/versionLabel';
import type { SaveProductInput } from './saveProductSchema';

/** Todo lo que se edita de un producto. */
export interface ProductDraft {
    formData: AdminProductFormData;
    variants: AdminVariant[];
    productImages: DraftImage[];
    productPatches: Set<string>;
    selectedLeagues: Set<string>;
    selectedPlayerIds: Set<string>;
    /** Orden con el que se guardó cada jugador, por si su plantilla no está cargada. */
    playerOrder?: ReadonlyMap<string, number>;
}

export const EMPTY_FORM: AdminProductFormData = {
    name: '',
    description: '',
    slug: '',
    image_url: '',
    team_id: '',
    league_id: '',
    category_id: '',
    brand_id: '',
    gender: '',
    active: true,
    featured: false,
    allows_customization: true,
    sort_order: 0,
    season: '',
    model_group: '',
    color_name: '',
    color_hex: '',
};

export const EMPTY_DRAFT: ProductDraft = {
    formData: EMPTY_FORM,
    variants: [],
    productImages: [],
    productPatches: new Set(),
    selectedLeagues: new Set(),
    selectedPlayerIds: new Set(),
};

const sorted = (ids: ReadonlySet<string>) => [...ids].sort();

/** Huella del producto: dos iguales significan que no hay nada por guardar. */
export function draftFingerprint(draft: ProductDraft): string {
    return JSON.stringify([
        { ...draft.formData, sort_order: Number(draft.formData.sort_order) || 0 },
        draft.variants.map(({ tempId, sizeIds, sold, ...variant }) => [variant.id ?? tempId, variant, sorted(sizeIds), Boolean(sold)]),
        draft.productImages.map((image) => image.image_url),
        sorted(draft.productPatches),
        sorted(draft.selectedLeagues),
        sorted(draft.selectedPlayerIds),
    ]);
}

/** Primer problema que impide guardar, o null si está listo. */
export function findDraftProblem({ formData, variants }: ProductDraft): string | null {
    if (!formData.name.trim()) return 'Falta el nombre del producto';
    if (!formData.category_id) return 'Falta elegir la categoría';
    const versions = new Set<string>();
    for (const variant of variants) {
        const label = formatVersionLabel(variant.version);
        // Una oculta puede repetirse: conserva los pedidos de cuando se vendía
        if (!variant.active) continue;
        if (versions.has(variant.version)) return `La versión ${label} está repetida`;
        versions.add(variant.version);
        if (!(variant.price > 0)) return `Falta el precio de la versión ${label}`;
        if (variant.active_original_price && variant.original_price <= variant.price) {
            return `En la versión ${label}, el precio de antes tiene que ser mayor que el actual`;
        }
    }
    return null;
}

const orNull = (value: string) => value.trim() || null;

export function buildSaveInput(draft: ProductDraft, teamPlayers: Pick<AdminPlayer, 'id' | 'number'>[], id?: string): SaveProductInput {
    const { formData: form } = draft;
    const leagues = [...draft.selectedLeagues];
    const numbers = new Map(teamPlayers.map((p) => [p.id, p.number]));
    return {
        id: id ?? null,
        product: {
            name: form.name.trim(),
            description: form.description,
            slug: form.slug || form.name,
            image_url: form.image_url,
            team_id: orNull(form.team_id),
            league_id: draft.selectedLeagues.has(form.league_id) ? form.league_id : (leagues[0] ?? null),
            category_id: orNull(form.category_id),
            brand_id: orNull(form.brand_id),
            gender: orNull(form.gender),
            active: form.active,
            featured: form.featured,
            allows_customization: form.allows_customization,
            sort_order: Math.max(0, Math.floor(Number(form.sort_order) || 0)),
            season: orNull(form.season),
            model_group: orNull(form.model_group),
            color_name: orNull(form.color_name),
            color_hex: orNull(form.color_hex),
        },
        variants: draft.variants.map((v) => ({
            id: v.id ?? null,
            version: v.version,
            price: v.price,
            // Sin costo escrito no se guarda cero: contabilidad lo leería como ganancia completa
            cost: v.cost > 0 ? v.cost : null,
            active: v.active,
            original_price: v.original_price,
            active_original_price: v.active_original_price,
            size_ids: [...v.sizeIds],
        })),
        league_ids: leagues,
        patch_ids: [...draft.productPatches],
        images: draft.productImages.map((image) => image.image_url),
        players: [...draft.selectedPlayerIds].map((playerId) => ({ id: playerId, sort_order: numbers.get(playerId) ?? draft.playerOrder?.get(playerId) ?? 0 })),
    };
}
