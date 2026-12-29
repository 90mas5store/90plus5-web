import type { AdminSize, CatalogItem } from '@/types/adminProduct';
import { sortStorefrontSizes } from '@/lib/utils/shoeSizes';

const SHOE_CATEGORY = /tenis|calzado|zapato|sneaker|taco/i;
const SHOE_LABEL = /^\d{1,2}(\.5)?(\s*(US|EU))?$/i;
const KID_LABEL = /niñ|infantil|año/i;

export function isShoeCategory(category?: Pick<CatalogItem, 'name'> | null): boolean {
    return Boolean(category && SHOE_CATEGORY.test(category.name));
}

/** Una talla tal como la ve el cliente. Puede existir varias veces en la base (una por público). */
export interface SizeOption {
    key: string;
    label: string;
    ids: string[];
    extraCost: number;
}

export interface SizeAudience {
    categoryId: string;
    categories: CatalogItem[];
    gender: string;
}

const keyOf = (label: string) => label.trim().toUpperCase();
const isKid = (size: AdminSize) => size.gender === 'kid' || KID_LABEL.test(size.label);

function belongsTo(size: AdminSize, { categoryId, categories, gender }: SizeAudience): boolean {
    if (size.active === false) return false;
    const productIsShoe = isShoeCategory(categories.find((c) => c.id === categoryId));
    const sizeIsShoe =
        isShoeCategory(categories.find((c) => c.id === size.category_id)) || (SHOE_LABEL.test(size.label.trim()) && !isKid(size));
    if (productIsShoe !== sizeIsShoe) return false;
    if (size.category_id && categoryId && size.category_id !== categoryId) return false;
    if (gender === 'kid') return isKid(size);
    if (isKid(size)) return false;
    return !gender || !size.gender || size.gender === gender;
}

function group(sizes: AdminSize[]): SizeOption[] {
    const groups = new Map<string, SizeOption>();
    for (const size of sortStorefrontSizes(sizes)) {
        const key = keyOf(size.label);
        const found = groups.get(key);
        if (!found) {
            groups.set(key, { key, label: size.label.trim(), ids: [size.id], extraCost: Number(size.additional_cost) || 0 });
            continue;
        }
        found.ids.push(size.id);
        found.extraCost = Math.max(found.extraCost, Number(size.additional_cost) || 0);
    }
    return [...groups.values()];
}

/** Tallas que le corresponden al producto según su categoría y su público. */
export function sizeOptionsFor(allSizes: AdminSize[], audience: SizeAudience): SizeOption[] {
    return group(allSizes.filter((size) => belongsTo(size, audience)));
}

/** Los ids marcados que muestran esa misma talla, aunque sean de otro público. */
function selectedIdsOf(option: SizeOption, selected: ReadonlySet<string>, allSizes: AdminSize[]): string[] {
    return allSizes.filter((s) => selected.has(s.id) && keyOf(s.label) === option.key).map((s) => s.id);
}

export function isOptionSelected(option: SizeOption, selected: ReadonlySet<string>, allSizes: AdminSize[]): boolean {
    return selectedIdsOf(option, selected, allSizes).length > 0;
}

export function toggleOption(option: SizeOption, selected: ReadonlySet<string>, allSizes: AdminSize[]): Set<string> {
    const next = new Set(selected);
    const current = selectedIdsOf(option, selected, allSizes);
    if (current.length > 0) current.forEach((id) => next.delete(id));
    else next.add(option.ids[0]);
    return next;
}

/** Marca o quita todas las tallas del producto sin tocar las que no se ven aquí. */
export function setAllOptions(options: SizeOption[], on: boolean, selected: ReadonlySet<string>, allSizes: AdminSize[]): Set<string> {
    return options.reduce<Set<string>>(
        (next, option) => (isOptionSelected(option, next, allSizes) === on ? next : toggleOption(option, next, allSizes)),
        new Set(selected)
    );
}

/** Tallas marcadas que el cliente ve en la tienda pero no son del público del producto. */
export function straySizes(options: SizeOption[], selected: ReadonlySet<string>, allSizes: AdminSize[]): SizeOption[] {
    const known = new Set(options.map((o) => o.key));
    return group(allSizes.filter((s) => s.active !== false && selected.has(s.id) && !known.has(keyOf(s.label))));
}

/** Cambia las tallas que no corresponden por las del producto; si no queda ninguna, marca todas las que sí. */
export function replaceStraySizes(options: SizeOption[], selected: ReadonlySet<string>, allSizes: AdminSize[]): Set<string> {
    const next = new Set(selected);
    straySizes(options, selected, allSizes).forEach((stray) => stray.ids.forEach((id) => next.delete(id)));
    return options.some((option) => isOptionSelected(option, next, allSizes)) ? next : setAllOptions(options, true, next, allSizes);
}

/** Las mismas tallas marcadas, pero las del público actual. Si ninguna coincide, todas las que corresponden. */
export function matchAudience(options: SizeOption[], selected: ReadonlySet<string>, allSizes: AdminSize[]): Set<string> {
    const kept = options.filter((option) => isOptionSelected(option, selected, allSizes));
    return new Set((kept.length > 0 ? kept : options).map((option) => option.ids[0]));
}
