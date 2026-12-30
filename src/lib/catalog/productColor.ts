import { COLOR_PRESETS, COLOR_WORDS } from '@/lib/config/colors';
import { normalizeSearchText } from '@/lib/search/textUtils';
import { slugifyName } from '@/lib/seo/catalogRoutes';

export interface ColorOption {
    name: string;
    hex: string;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Muestra que corresponde a un nombre de color. Si tiene dos («Blanco / Rojo»), manda el primero. */
export function colorHexFor(name: string, known: ColorOption[] = []): string {
    const options = [...COLOR_PRESETS, ...known];
    const find = (value: string) => options.find((option) => same(option.name, value))?.hex;
    return find(name) ?? find(name.split('/')[0]) ?? '';
}

const wordsOf = (text?: string | null) => normalizeSearchText(text).split(' ').filter(Boolean);
const familyKey = (name: string) => slugifyName(name) ?? name;

/** Palabra de color → color de la tienda: "roja" es Rojo y "dorado" es Amarillo / Dorado. */
const FAMILY_BY_WORD = new Map(
    COLOR_WORDS.flatMap((group) => {
        const words = group.flatMap(wordsOf);
        const preset = COLOR_PRESETS.find(({ name }) => wordsOf(name).some((word) => words.includes(word)));
        return preset ? words.map((word): [string, string] => [word, familyKey(preset.name)]) : [];
    })
);

const FAMILY_KEYS = new Set(FAMILY_BY_WORD.values());

/** Colores por los que se puede filtrar. "Blanco / Negro" no es uno: esas camisas salen en los dos. */
export const COLOR_FAMILIES = COLOR_PRESETS.map(({ name, hex }) => ({ value: familyKey(name), label: name, hex })).filter(
    ({ value }) => FAMILY_KEYS.has(value)
);

/** Colores de la tienda en los que cae el color cargado en un producto. */
export function colorFamiliesOf(colorName?: string | null): string[] {
    return [...new Set(wordsOf(colorName).flatMap((word) => FAMILY_BY_WORD.get(word) ?? []))];
}
