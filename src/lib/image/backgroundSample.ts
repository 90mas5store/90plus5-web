export interface BackgroundSample {
    red: number;
    green: number;
    blue: number;
    /** Cuánto puede variar un color y seguir siendo fondo. */
    tolerance: number;
}

export const LIGHT_BACKGROUND: BackgroundSample = { red: 245, green: 245, blue: 245, tolerance: 6 };

const SAMPLES_PER_SIDE = 120;
const OPAQUE = 200;
const ascending = (a: number, b: number) => a - b;
const at = (values: number[], share: number) => [...values].sort(ascending)[Math.floor(values.length * share)];

/** El color del fondo, tomado de las cuatro orillas de la foto. */
export function sampleBackground({ data, width, height }: Pick<ImageData, 'data' | 'width' | 'height'>): BackgroundSample {
    const colors: [number, number, number][] = [];
    const add = (x: number, y: number) => {
        const i = (y * width + x) * 4;
        if (data[i + 3] >= OPAQUE) colors.push([data[i], data[i + 1], data[i + 2]]);
    };
    for (let x = 0; x < width; x += Math.max(1, Math.floor(width / SAMPLES_PER_SIDE))) {
        add(x, 0);
        add(x, height - 1);
    }
    for (let y = 0; y < height; y += Math.max(1, Math.floor(height / SAMPLES_PER_SIDE))) {
        add(0, y);
        add(width - 1, y);
    }
    if (colors.length === 0) return LIGHT_BACKGROUND;

    const [red, green, blue] = [0, 1, 2].map((channel) => at(colors.map((color) => color[channel]), 0.5));
    const spread = at(colors.map(([r, g, b]) => Math.max(Math.abs(r - red), Math.abs(g - green), Math.abs(b - blue))), 0.75);
    return { red, green, blue, tolerance: Math.max(4, Math.min(14, Math.round(spread * 2 + 4))) };
}
