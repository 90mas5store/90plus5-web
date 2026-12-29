/** Una camisa elegida para una colección o un correo. */
export interface CollectionProduct {
    id: string;
    name: string;
    image_url: string;
    team_name?: string;
    team_logo?: string;
    team_id?: string;
    /** Precio más bajo a la venta. */
    price?: number;
}

type Team = { name: string; logo_url?: string | null };

interface ProductRow {
    id: string;
    name: string;
    image_url: string | null;
    team_id?: string | null;
    teams?: Team | Team[] | null;
    product_variants?: { price: number; active: boolean }[] | null;
}

/** Columnas que pide `toCollectionProduct`. */
export const COLLECTION_PRODUCT_FIELDS = 'id, name, image_url, team_id, teams ( name, logo_url ), product_variants ( price, active )';

export function toCollectionProduct(row: unknown): CollectionProduct {
    const { id, name, image_url, team_id, teams, product_variants } = row as ProductRow;
    const team = Array.isArray(teams) ? teams[0] : teams;
    const prices = (product_variants ?? []).filter(({ active }) => active).map(({ price }) => price);
    return {
        id,
        name,
        image_url: image_url ?? '',
        team_name: team?.name,
        team_logo: team?.logo_url ?? undefined,
        team_id: team_id ?? undefined,
        price: prices.length > 0 ? Math.min(...prices) : undefined,
    };
}
