/**
 * Colores de la tienda: los que ofrece el admin y las palabras con que los clientes los buscan.
 * El color de cada producto se carga en el admin; aquí solo se define cómo se nombra.
 */
export const COLOR_PRESETS: { name: string; hex: string }[] = [
    { name: 'Blanco', hex: '#F8FAFC' },
    { name: 'Negro', hex: '#111318' },
    { name: 'Blanco / Negro', hex: '#E2E8F0' },
    { name: 'Gris', hex: '#94A3B8' },
    { name: 'Crema / Beige', hex: '#E7DEC8' },
    { name: 'Café / Mocha', hex: '#6F4E37' },
    { name: 'Rojo', hex: '#DC2626' },
    { name: 'Vino', hex: '#7F1D1D' },
    { name: 'Naranja', hex: '#F97316' },
    { name: 'Azul', hex: '#2563EB' },
    { name: 'Celeste', hex: '#7DD3FC' },
    { name: 'Verde', hex: '#16A34A' },
    { name: 'Amarillo / Dorado', hex: '#EAB308' },
    { name: 'Morado', hex: '#7C3AED' },
    { name: 'Rosa', hex: '#F472B6' },
    { name: 'Multicolor', hex: '#8B5CF6' },
];

export const MAX_COLOR_NAME = 40;

/** Cada grupo reúne las formas de pedir un mismo color: género, plural, sinónimos e inglés común. */
export const COLOR_WORDS: string[][] = [
    ['blanco', 'blanca', 'blancos', 'blancas', 'white'],
    ['negro', 'negra', 'negros', 'negras', 'black'],
    ['gris', 'grises', 'plateado', 'plateada', 'plata'],
    ['crema', 'beige', 'hueso'],
    ['café', 'marrón', 'mocha'],
    ['rojo', 'roja', 'rojos', 'rojas'],
    ['vino', 'granate', 'guinda', 'burdeos'],
    ['naranja', 'naranjas', 'anaranjado', 'anaranjada'],
    ['azul', 'azules', 'marino'],
    ['celeste', 'celestes'],
    ['verde', 'verdes'],
    ['amarillo', 'amarilla', 'amarillos', 'amarillas'],
    ['dorado', 'dorada', 'dorados', 'doradas', 'oro'],
    ['morado', 'morada', 'morados', 'moradas', 'púrpura', 'violeta', 'lila'],
    ['rosa', 'rosas', 'rosado', 'rosada', 'fucsia'],
    ['multicolor', 'multicolores'],
];
