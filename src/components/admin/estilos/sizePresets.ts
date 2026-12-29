import type { Category, Size } from './types';

export type SizePreset = 'clothing' | 'kids' | 'shoes_us' | 'shoes_eu';
export type SizeKind = 'clothing' | 'kids' | 'shoes';

interface PresetSize {
    label: string;
    sort_order: number;
    additional_cost: number;
    gender: 'man' | 'woman' | 'kid' | null;
}

const scale = (labels: string[], detail: (label: string) => Partial<PresetSize> = () => ({})): PresetSize[] =>
    labels.map((label, index) => ({ label, sort_order: index + 1, additional_cost: 0, gender: null, ...detail(label) }));

/** Las tallas grandes le cuestan más a la fábrica. */
const LARGE_SIZE_COST = 100;
const byFoot = (womanUntil: number, manFrom: number) => (label: string) => {
    const size = parseFloat(label);
    return { gender: size <= womanUntil ? ('woman' as const) : size >= manFrom ? ('man' as const) : null };
};

export const SIZE_PRESETS: Record<SizePreset, { name: string; detail: string; sizes: PresetSize[] }> = {
    clothing: {
        name: 'Ropa de adulto',
        detail: 'XS a 4XL',
        sizes: scale(['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'], (label) => (/^[34]XL$/.test(label) ? { additional_cost: LARGE_SIZE_COST } : {})),
    },
    kids: {
        name: 'Niños',
        detail: '2 a 16 años',
        sizes: scale(['2', '4', '6', '8', '10', '12', '14', '16'].map((years) => `${years} años`), () => ({ gender: 'kid' })),
    },
    shoes_us: {
        name: 'Calzado US',
        detail: '5 a 12',
        sizes: scale(['5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'], byFoot(6.5, 9)),
    },
    shoes_eu: {
        name: 'Calzado EU',
        detail: '35 a 45',
        sizes: scale(Array.from({ length: 11 }, (_, index) => `${index + 35} EU`), byFoot(37, 42)),
    },
};

const SHOE_LABEL = /^(\d{1,2}(\.5)?|\d{2})(\s*(US|EU))?$/i;

export const findShoeCategory = (categories: Category[]) => categories.find(({ name }) => /tenis|calzado|zapato/i.test(name));

export function sizeKind(size: Pick<Size, 'label' | 'gender' | 'category_id'>, shoeCategoryId?: string): SizeKind {
    if (shoeCategoryId && size.category_id === shoeCategoryId) return 'shoes';
    if (size.gender === 'kid' || /año|infantil/i.test(size.label)) return 'kids';
    return SHOE_LABEL.test(size.label.trim()) ? 'shoes' : 'clothing';
}
