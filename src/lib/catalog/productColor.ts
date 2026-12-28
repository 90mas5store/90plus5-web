import { COLOR_PRESETS } from '@/lib/config/colors';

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
