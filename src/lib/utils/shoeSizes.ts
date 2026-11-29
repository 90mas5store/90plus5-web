import { AudienceGender, FitPreference } from './sizeRecommender';

export type ShoeSizeSystem = 'US' | 'EU';

export interface ShoeSizeEntry {
    usMen: string;
    usWomen: string;
    eu: string;
    cm: number;
}

export interface ConvertedShoeSize {
    rawLabel: string;
    primaryLabel: string;
    secondaryLabel: string;
    usLabel: string;
    euLabel: string;
    cm: number | null;
    isShoeNumeric: boolean;
}

export interface ShoeSizeRecommendation {
    recommendedUs: string;
    recommendedEu: string;
    recommendedCanonical: string;
    footCm: number;
    targetInsoleCm: number;
    brandTip: string;
    explanation: string;
}

/**
 * Tabla maestra estándar de equivalencias de calzado adulto/unisex (estándar Nike / Jordan / Internacional).
 * En Honduras se utiliza indistintamente numeración US (ej. 9.5) y EU (ej. 43).
 */
export const ADULT_SHOE_SIZE_TABLE: ShoeSizeEntry[] = [
    { usMen: '4', usWomen: '5.5', eu: '36', cm: 22.5 },
    { usMen: '4.5', usWomen: '6', eu: '36.5', cm: 23.0 },
    { usMen: '5', usWomen: '6.5', eu: '37.5', cm: 23.5 },
    { usMen: '5.5', usWomen: '7', eu: '38', cm: 24.0 },
    { usMen: '6', usWomen: '7.5', eu: '38.5', cm: 24.2 },
    { usMen: '6.5', usWomen: '8', eu: '39', cm: 24.5 },
    { usMen: '7', usWomen: '8.5', eu: '40', cm: 25.0 },
    { usMen: '7.5', usWomen: '9', eu: '40.5', cm: 25.5 },
    { usMen: '8', usWomen: '9.5', eu: '41', cm: 26.0 },
    { usMen: '8.5', usWomen: '10', eu: '42', cm: 26.5 },
    { usMen: '9', usWomen: '10.5', eu: '42.5', cm: 27.0 },
    { usMen: '9.5', usWomen: '11', eu: '43', cm: 27.5 },
    { usMen: '10', usWomen: '11.5', eu: '44', cm: 28.0 },
    { usMen: '10.5', usWomen: '12', eu: '44.5', cm: 28.5 },
    { usMen: '11', usWomen: '12.5', eu: '45', cm: 29.0 },
    { usMen: '11.5', usWomen: '13', eu: '45.5', cm: 29.5 },
    { usMen: '12', usWomen: '13.5', eu: '46', cm: 30.0 },
    { usMen: '13', usWomen: '14.5', eu: '47.5', cm: 31.0 },
];

/**
 * Escala dedicada cuando un producto está marcado explícitamente como Dama ('woman'),
 * donde la etiqueta US en caja corresponde a US Women (5 US Women = 35.5 EU, 7 US Women = 38 EU, etc.)
 */
export const WOMEN_SHOE_SIZE_TABLE: ShoeSizeEntry[] = [
    { usWomen: '5', usMen: '3.5', eu: '35.5', cm: 22.0 },
    { usWomen: '5.5', usMen: '4', eu: '36', cm: 22.5 },
    { usWomen: '6', usMen: '4.5', eu: '36.5', cm: 23.0 },
    { usWomen: '6.5', usMen: '5', eu: '37.5', cm: 23.5 },
    { usWomen: '7', usMen: '5.5', eu: '38', cm: 24.0 },
    { usWomen: '7.5', usMen: '6', eu: '38.5', cm: 24.5 },
    { usWomen: '8', usMen: '6.5', eu: '39', cm: 25.0 },
    { usWomen: '8.5', usMen: '7', eu: '40', cm: 25.5 },
    { usWomen: '9', usMen: '7.5', eu: '40.5', cm: 26.0 },
    { usWomen: '9.5', usMen: '8', eu: '41', cm: 26.5 },
    { usWomen: '10', usMen: '8.5', eu: '42', cm: 27.0 },
];

/**
 * Escala infantil (Kids / Youth)
 */
export const KIDS_SHOE_SIZE_TABLE: { usKid: string; eu: string; cm: number }[] = [
    { usKid: '11C', eu: '28', cm: 17.0 },
    { usKid: '12C', eu: '29.5', cm: 18.0 },
    { usKid: '13C', eu: '31', cm: 19.0 },
    { usKid: '1Y', eu: '32', cm: 20.0 },
    { usKid: '2Y', eu: '33.5', cm: 21.0 },
    { usKid: '3Y', eu: '35', cm: 22.0 },
    { usKid: '3.5', eu: '35.5', cm: 22.5 },
    { usKid: '4', eu: '36', cm: 23.0 },
    { usKid: '4.5', eu: '36.5', cm: 23.5 },
    { usKid: '5', eu: '37.5', cm: 23.5 },
    { usKid: '5.5', eu: '38', cm: 24.0 },
    { usKid: '6', eu: '38.5', cm: 24.0 },
    { usKid: '6.5', eu: '39', cm: 24.5 },
    { usKid: '7', eu: '40', cm: 25.0 },
];

export const SNEAKER_COLOR_PRESETS: { name: string; hex: string }[] = [
    { name: 'Blanco', hex: '#F8FAFC' },
    { name: 'Negro', hex: '#111318' },
    { name: 'Blanco / Negro', hex: '#E2E8F0' },
    { name: 'Gris', hex: '#94A3B8' },
    { name: 'Crema / Beige', hex: '#E7DEC8' },
    { name: 'Café / Mocha', hex: '#6F4E37' },
    { name: 'Rojo', hex: '#DC2626' },
    { name: 'Azul', hex: '#2563EB' },
    { name: 'Verde', hex: '#16A34A' },
    { name: 'Amarillo / Dorado', hex: '#EAB308' },
    { name: 'Rosa', hex: '#F472B6' },
    { name: 'Multicolor', hex: '#8B5CF6' },
];

const ADIDAS_EU_OVERRIDES: Record<string, string> = {
    '7': '40',
    '7.5': '40.5',
    '8': '41.5',
    '8.5': '42',
    '9': '42.5',
    '9.5': '43.5',
    '10': '44',
    '10.5': '44.5',
    '11': '45.5',
    '12': '46.5',
};

/**
 * Detecta de forma confiable si un producto pertenece a la vertical de tenis / calzado.
 */
export function isShoeProduct(params: {
    categoryName?: string | null;
    categorySlug?: string | null;
    productName?: string | null;
    availableSizes?: string[];
}): boolean {
    const catText = `${params.categoryName || ''} ${params.categorySlug || ''}`.toLowerCase();
    if (/tenis|calzado|zapato|sneaker|taco|botin/i.test(catText)) {
        return true;
    }

    // Fallback por formato de tallas: si las tallas son números tipo 7, 7.5, 8, 8.5, 9, 9.5, 10 o 38..45 (y no ropa infantil 16..28 par)
    if (params.availableSizes && params.availableSizes.length > 0) {
        const trimmed = params.availableSizes.map((s) => s.trim());
        const hasHalfSize = trimmed.some((s) => /^\d{1,2}\.5(\s*(US|EU))?$/i.test(s));
        if (hasHalfSize) return true;

        const shoeRangeCount = trimmed.filter((s) => {
            if (/año/i.test(s)) return false;
            const match = s.match(/^(\d{1,2})(\s*(US|EU))?$/i);
            if (!match) return false;
            const num = Number(match[1]);
            return (num >= 5 && num <= 13) || (num >= 36 && num <= 47);
        }).length;

        if (shoeRangeCount >= 2 && shoeRangeCount >= trimmed.length * 0.6) {
            return true;
        }
    }

    return false;
}

/**
 * Convierte una etiqueta de talla almacenada en BD (ej. "9.5", "43", "8.5 US")
 * al sistema visual elegido por el comprador ('US' o 'EU'), devolviendo etiqueta principal y equivalencia secundaria.
 */
export function convertShoeSizeLabel(
    rawLabel: string,
    targetSystem: ShoeSizeSystem,
    gender?: string | null,
    brandName?: string | null
): ConvertedShoeSize {
    const clean = rawLabel.trim();
    const normalizedGender = detectSimpleGender(gender);
    const isAdidas = /adidas/i.test(brandName || '');

    // Extraer número limpio si viene como "9.5", "9.5 US", "43 EU", etc.
    const match = clean.match(/^(\d{1,2}(?:\.5)?)\s*(US|EU)?$/i);
    if (!match) {
        return {
            rawLabel: clean,
            primaryLabel: clean,
            secondaryLabel: '',
            usLabel: clean,
            euLabel: clean,
            cm: null,
            isShoeNumeric: false,
        };
    }

    const numStr = match[1];
    const explicitUnit = match[2]?.toUpperCase() as ShoeSizeSystem | undefined;
    const numVal = parseFloat(numStr);

    // Determinar si el número base está en escala US (3.5 - 15) o EU (28 - 49)
    const sourceSystem: ShoeSizeSystem =
        explicitUnit || (numVal >= 27 ? 'EU' : 'US');

    const table =
        normalizedGender === 'woman' ? WOMEN_SHOE_SIZE_TABLE : ADULT_SHOE_SIZE_TABLE;

    let usLabel = numStr;
    let euLabel = numStr;
    let cm: number | null = null;

    if (sourceSystem === 'US') {
        const entry = table.find((row) =>
            normalizedGender === 'woman' ? row.usWomen === numStr : row.usMen === numStr
        ) || ADULT_SHOE_SIZE_TABLE.find((row) => row.usMen === numStr);

        if (entry) {
            usLabel = normalizedGender === 'woman' ? entry.usWomen : entry.usMen;
            euLabel =
                normalizedGender !== 'woman' && isAdidas && ADIDAS_EU_OVERRIDES[usLabel]
                    ? ADIDAS_EU_OVERRIDES[usLabel]
                    : entry.eu;
            cm = entry.cm;
        } else {
            // Interpolación segura fuera de tabla
            const approxEu = Math.round((numVal + 33.5) * 2) / 2;
            euLabel = String(approxEu);
        }
    } else {
        // Fuente en EU
        const entry =
            table.find((row) => row.eu === numStr) ||
            ADULT_SHOE_SIZE_TABLE.reduce((prev, curr) =>
                Math.abs(parseFloat(curr.eu) - numVal) < Math.abs(parseFloat(prev.eu) - numVal)
                    ? curr
                    : prev
            );

        euLabel = numStr;
        usLabel = normalizedGender === 'woman' ? entry.usWomen : entry.usMen;
        cm = entry.cm;
    }

    const primaryLabel = targetSystem === 'US' ? usLabel : euLabel;
    const secondaryLabel = targetSystem === 'US' ? `EU ${euLabel}` : `US ${usLabel}`;

    return {
        rawLabel: clean,
        primaryLabel,
        secondaryLabel,
        usLabel,
        euLabel,
        cm,
        isShoeNumeric: true,
    };
}

/**
 * Recomienda la talla ideal de tenis a partir de la longitud real del pie en centímetros,
 * ajustando según preferencia de calce y horma de marca.
 */
export function recommendShoeSizeByCm(params: {
    footLengthCm: number;
    audienceGender?: AudienceGender;
    brandName?: string | null;
    fitPreference?: FitPreference;
    availableSizes?: string[];
}): ShoeSizeRecommendation {
    const {
        footLengthCm,
        audienceGender = 'man',
        brandName,
        fitPreference = 'normal',
        availableSizes = [],
    } = params;

    const brand = (brandName || 'Estándar').trim();
    const lowerBrand = brand.toLowerCase();

    // Ajuste de holgura en centímetros según preferencia y horma
    let allowanceCm = 0.5; // Holgura anatómica estándar recomendada
    if (fitPreference === 'tight') allowanceCm = 0.2;
    if (fitPreference === 'loose') allowanceCm = 0.8;

    let brandTip = 'Horma estándar fiel a la talla (True to Size).';
    if (lowerBrand.includes('nike') || lowerBrand.includes('jordan')) {
        brandTip =
            'Nike y Jordan suelen tener puntera ligeramente estilizada; si tenés pie ancho, media talla arriba brinda mayor comodidad.';
    } else if (lowerBrand.includes('adidas')) {
        brandTip =
            'Siluetas clásicas de Adidas (Samba, Gazelle, Spezial) calzan fieles a lo largo con perfil estilizado.';
    } else if (lowerBrand.includes('new balance')) {
        brandTip =
            'New Balance destaca por una horma ergonómica y cómoda, fiel a tu medida habitual.';
    } else if (lowerBrand.includes('yeezy')) {
        allowanceCm += 0.4;
        brandTip = 'Horma reducida en puntera; ajustamos +0.5 US automáticamente.';
    }

    const targetCm = Math.round((footLengthCm + allowanceCm) * 10) / 10;

    if (audienceGender === 'kid') {
        const bestKid =
            KIDS_SHOE_SIZE_TABLE.find((r) => r.cm >= targetCm) ||
            KIDS_SHOE_SIZE_TABLE[KIDS_SHOE_SIZE_TABLE.length - 1];

        return {
            recommendedUs: bestKid.usKid,
            recommendedEu: bestKid.eu,
            recommendedCanonical: matchCanonicalAvailable(
                bestKid.usKid,
                bestKid.eu,
                availableSizes,
                'kid'
            ),
            footCm: footLengthCm,
            targetInsoleCm: targetCm,
            brandTip,
            explanation: `Para un pie infantil de ${footLengthCm.toFixed(1)} cm, recomendamos ${bestKid.usKid} US (${bestKid.eu} EU) dejando margen cómodo de crecimiento.`,
        };
    }

    const table =
        audienceGender === 'woman' ? WOMEN_SHOE_SIZE_TABLE : ADULT_SHOE_SIZE_TABLE;

    const best =
        table.find((r) => r.cm >= targetCm) || table[table.length - 1];

    const recUs = audienceGender === 'woman' ? best.usWomen : best.usMen;
    const isAdidas = lowerBrand.includes('adidas');
    const recEu =
        audienceGender !== 'woman' && isAdidas && ADIDAS_EU_OVERRIDES[recUs]
            ? ADIDAS_EU_OVERRIDES[recUs]
            : best.eu;

    const canonical = matchCanonicalAvailable(
        recUs,
        recEu,
        availableSizes,
        audienceGender,
        brandName
    );

    return {
        recommendedUs: recUs,
        recommendedEu: recEu,
        recommendedCanonical: canonical,
        footCm: footLengthCm,
        targetInsoleCm: targetCm,
        brandTip,
        explanation: `Con ${footLengthCm.toFixed(1)} cm de talón a punta, tu medida exacta es ${recUs} US / ${recEu} EU (${best.cm} cm de plantilla).`,
    };
}

function matchCanonicalAvailable(
    recUs: string,
    recEu: string,
    availableSizes: string[],
    gender: AudienceGender,
    brandName?: string | null
): string {
    if (!availableSizes || availableSizes.length === 0) return recUs;
    const direct = availableSizes.find((s) => {
        const conv = convertShoeSizeLabel(s, 'US', gender, brandName);
        return (
            conv.usLabel.toLowerCase() === recUs.toLowerCase() ||
            conv.euLabel.toLowerCase() === recEu.toLowerCase() ||
            s.trim().toLowerCase() === recUs.toLowerCase()
        );
    });
    return direct || recUs;
}

function detectSimpleGender(gender?: string | null): AudienceGender {
    if (!gender) return 'man';
    const g = gender.toLowerCase().trim();
    if (g === 'woman' || g === 'mujer' || g === 'women' || g === 'dama') return 'woman';
    if (g === 'kid' || g === 'nino' || g === 'kids' || g === 'infantil') return 'kid';
    return 'man';
}

const CLOTHING_ORDER: Record<string, number> = {
    '3XS': 1,
    'XXS': 2,
    '2XS': 2,
    'XS': 3,
    'S': 4,
    'M': 5,
    'L': 6,
    'XL': 7,
    '2XL': 8,
    'XXL': 8,
    '3XL': 9,
    'XXXL': 9,
    '4XL': 10,
    '5XL': 11,
};

/**
 * Ordena tallas en la tienda de forma inteligente:
 * - Calzado numérico ascendente (5, 5.5, 6, ..., 12 o 36..46)
 * - Infantil por edad/número
 * - Ropa adulto (XS -> 4XL)
 */
export function sortStorefrontSizes<T extends { label: string; sort_order?: number | null }>(
    sizes: T[]
): T[] {
    return [...sizes].sort((a, b) => {
        const la = a.label.trim();
        const lb = b.label.trim();

        const isNumA = /^(\d{1,2}(?:\.5)?)\s*(US|EU|Y|C)?$/i.test(la) && !/año/i.test(la);
        const isNumB = /^(\d{1,2}(?:\.5)?)\s*(US|EU|Y|C)?$/i.test(lb) && !/año/i.test(lb);
        if (isNumA && isNumB) {
            const va = parseFloat(la.replace(/[^\d.]/g, ''));
            const vb = parseFloat(lb.replace(/[^\d.]/g, ''));
            if (!isNaN(va) && !isNaN(vb) && va !== vb) return va - vb;
        }

        const isKidA = /año/i.test(la);
        const isKidB = /año/i.test(lb);
        if (isKidA && isKidB) {
            const va = parseInt(la.replace(/[^\d]/g, ''), 10);
            const vb = parseInt(lb.replace(/[^\d]/g, ''), 10);
            if (!isNaN(va) && !isNaN(vb) && va !== vb) return va - vb;
        }

        const ua = la.toUpperCase();
        const ub = lb.toUpperCase();
        if (CLOTHING_ORDER[ua] !== undefined && CLOTHING_ORDER[ub] !== undefined) {
            return CLOTHING_ORDER[ua] - CLOTHING_ORDER[ub];
        }

        const sa = a.sort_order ?? 99;
        const sb = b.sort_order ?? 99;
        if (sa !== sb) return sa - sb;

        return la.localeCompare(lb, undefined, { numeric: true });
    });
}

