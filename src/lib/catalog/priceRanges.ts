import { formatPrice } from '@/lib/products/price';

/** Los cortes se redondean a esta cantidad. */
const STEP = 100;
/** Tope de "Más de…": el valor viaja en la URL como mínimo-máximo. */
const NO_LIMIT = 99999;

const amount = (value: number) => `L ${formatPrice(value)}`;

/** Límites de un rango de la URL. Lo que no sea un número no limita. */
export function parsePriceRange(range: string): { min: number; max: number } {
    const [min, max] = range.split('-').map(Number);
    return { min: min || 0, max: max || Infinity };
}

/** Texto de un rango de la URL ("901-1000"), también para enlaces viejos que ya no se ofrecen. */
export function priceRangeLabel(range: string): string {
    const [min, max] = range.split('-').map(Number);
    if (Number.isNaN(min) || Number.isNaN(max)) return range;
    const from = amount(Math.floor(min / STEP) * STEP);
    if (min <= 0) return `Hasta ${amount(max)}`;
    return max >= NO_LIMIT ? `Más de ${from}` : `${from} a ${amount(max)}`;
}

/**
 * Rangos sacados de los precios reales de lo que se está viendo: tres grupos parecidos en
 * cantidad y ninguno vacío. Sin precios distintos no hay nada que filtrar y devuelve [].
 */
export function buildPriceRanges(prices: number[]): string[] {
    const ceilings = prices
        .filter((price) => Number.isFinite(price) && price > 0)
        .map((price) => Math.ceil(price / STEP) * STEP)
        .sort((a, b) => a - b);
    const distinct = [...new Set(ceilings)];
    if (distinct.length < 2) return [];

    // El último corte posible no sirve: dejaría vacío el rango "Más de…"
    const candidates = distinct.slice(0, -1);
    const covered = (cut: number) => ceilings.filter((ceiling) => ceiling <= cut).length / ceilings.length;
    const closest = (share: number, options: number[]) =>
        options.reduce((best, cut) => (Math.abs(covered(cut) - share) < Math.abs(covered(best) - share) ? cut : best));

    const first = closest(1 / 3, candidates);
    const higher = candidates.filter((cut) => cut > first);
    const cuts = higher.length > 0 ? [first, closest(2 / 3, higher)] : [first];

    return [...cuts, NO_LIMIT].map((max, index) => `${index === 0 ? 0 : cuts[index - 1] + 1}-${max}`);
}
