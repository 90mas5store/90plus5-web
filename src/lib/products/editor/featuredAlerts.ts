import { plainText } from '@/lib/admin/pagedList';
import type { ProductDraft } from './productDraft';

/** Lo que se necesita saber de cada destacada para acomodar la portada. */
export interface FeaturedProduct {
    id: string;
    name: string;
    sort_order: number | null;
    active: boolean;
    team_id: string | null;
    brand_id: string | null;
    season: string | null;
    model_group: string | null;
    teams?: { name: string } | { name: string }[] | null;
}

export function featuredName({ name, teams }: FeaturedProduct): string {
    const team = Array.isArray(teams) ? teams[0] : teams;
    return team ? `${team.name} · ${name}` : name;
}

/** Manga corta y manga larga de la misma camisa se ven casi iguales en la portada. */
const SLEEVES = /\bmanga (corta|larga)\b/g;
const modelName = (name: string) => plainText(name).replace(SLEEVES, '').replace(/[^a-z0-9]+/g, ' ').trim();

const listOf = (items: string[]) => new Intl.ListFormat('es', { type: 'conjunction' }).format(items);
const placesOf = (places: number[]) => `${places.length === 1 ? 'puesto' : 'puestos'} ${listOf(places.map(String))}`;

interface FeaturedContext {
    productId?: string;
    draft: ProductDraft;
    /** Las destacadas de hoy, en su orden. */
    featured: FeaturedProduct[];
    teams: { id: string; name: string }[];
    brands: { id: string; name: string }[];
}

/** Lo que conviene revisar antes de destacar un producto. Son avisos: ninguno impide guardar. */
export function featuredAlerts({ productId, draft, featured, teams, brands }: FeaturedContext): string[] {
    const { formData: form, variants } = draft;
    if (!form.featured) return [];

    const alerts: string[] = [];
    if (!form.active) alerts.push('Está oculto: no sale en la portada hasta que lo pongas visible.');
    if (!form.image_url) alerts.push('No tiene foto principal.');
    if (!variants.some((variant) => variant.active)) alerts.push('No tiene ninguna versión a la venta.');

    // Los puestos se cuentan como van a quedar al guardar: este entra en el suyo y los que siguen bajan uno
    const others = featured.filter((product) => product.id !== productId);
    const own = Math.min(Math.max(0, Number(form.sort_order) || 0), others.length);
    const placed = others
        .map((product, index) => ({ product, place: index < own ? index + 1 : index + 2 }))
        .filter(({ product }) => product.active);

    const model = modelName(form.name);
    const sameOwner = placed.filter(({ product }) =>
        form.team_id ? product.team_id === form.team_id : Boolean(form.brand_id) && !product.team_id && product.brand_id === form.brand_id
    );
    const repeated = placed.filter(({ product }) => {
        if (form.model_group.trim() && product.model_group === form.model_group.trim()) return true;
        const sameSeason = (product.season ?? '').trim() === form.season.trim();
        return Boolean(model) && sameSeason && modelName(product.name) === model && sameOwner.some((other) => other.product === product);
    });
    for (const { product, place } of repeated) {
        alerts.push(`Parece repetido: «${featuredName(product)}» ya está en el puesto ${place}.`);
    }

    if (sameOwner.length > 0) {
        const owner = (form.team_id ? teams : brands).find(({ id }) => id === (form.team_id || form.brand_id))?.name ?? 'lo mismo';
        alerts.push(`Ya hay ${sameOwner.length} de ${owner}: ${placesOf(sameOwner.map(({ place }) => place))}.`);
        // Los ocultos no se ven: el vecino es el visible más cercano
        const before = placed.filter(({ place }) => place <= own).at(-1);
        const after = placed.find(({ place }) => place > own + 1);
        if ([before, after].some((neighbor) => neighbor && sameOwner.includes(neighbor))) {
            alerts.push(`Queda junto a otro de ${owner}. En otro puesto la fila se ve más variada.`);
        }
    }
    return alerts;
}
