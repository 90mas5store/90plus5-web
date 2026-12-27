import { z } from 'zod';
import { isShoeProduct } from '@/lib/utils/shoeSizes';
import { VERSION_NAMES } from '@/lib/products/versionLabel';

export const PRODUCT_DETAILS_KEY = 'product_details';

const MAX_TEXT = 220;
const text = z.string().trim().max(MAX_TEXT, `Cada texto admite hasta ${MAX_TEXT} caracteres`);

export const productDetailsSchema = z.object({
    player: text,
    fan: text,
    customization: text,
    care: text,
    shoeSizing: text,
});
export type ProductDetailsSettings = z.infer<typeof productDetailsSchema>;
export type ProductDetailId = keyof ProductDetailsSettings;

/** Etiqueta en la ficha y en qué productos aparece cada texto. */
export const PRODUCT_DETAIL_FIELDS: { id: ProductDetailId; label: string; when: string }[] = [
    { id: 'player', label: `Versión ${VERSION_NAMES.player}`, when: 'Si el producto la tiene a la venta' },
    { id: 'fan', label: `Versión ${VERSION_NAMES.fan}`, when: 'Si el producto la tiene a la venta' },
    { id: 'customization', label: 'Nombre y número', when: 'Si el producto se puede personalizar' },
    { id: 'care', label: 'Cuidado', when: 'En camisas y demás prendas' },
    { id: 'shoeSizing', label: 'Talla', when: 'En tenis' },
];

/** Punto de partida mientras el admin no haya guardado los suyos. */
export const INITIAL_PRODUCT_DETAILS: ProductDetailsSettings = {
    player: 'Corte ajustado al cuerpo, tela ligera y escudos termosellados.',
    fan: 'Corte recto, más cómodo, y escudos bordados.',
    customization: 'Podés agregar el de un jugador o el tuyo.',
    care: 'Lavala al revés, con agua fría y sin secadora. No planches sobre el estampado.',
    shoeSizing: 'Elegí la talla que usás normalmente. Si dudás entre dos, escribinos antes de pedir.',
};

/** Accesorios: no llevan las indicaciones de lavado de una camisa. */
const ACCESSORY = /gorra|bal[oó]n|calceta/i;

interface DetailsInput {
    name: string;
    allows_customization?: boolean;
    categories: { name: string; slug?: string | null } | null;
    variants: { version: string; active: boolean }[] | null;
}

export interface ProductDetail {
    label: string;
    text: string;
}

/** Datos que aplican a este producto, según lo que de verdad tiene a la venta. */
export function buildProductDetails(product: DetailsInput, settings: ProductDetailsSettings): ProductDetail[] {
    const isShoe = isShoeProduct({
        categoryName: product.categories?.name,
        categorySlug: product.categories?.slug,
        productName: product.name,
    });
    const sells = (pattern: RegExp) => (product.variants ?? []).some((v) => v.active && pattern.test(v.version ?? ''));
    const applies: Record<ProductDetailId, boolean> = {
        player: sells(/jugador|player/i),
        fan: sells(/aficionado|fan/i),
        customization: !isShoe && Boolean(product.allows_customization),
        care: !isShoe && !ACCESSORY.test(product.name),
        shoeSizing: isShoe,
    };

    return PRODUCT_DETAIL_FIELDS.filter(({ id }) => applies[id] && settings[id]).map(({ id, label }) => ({
        label,
        text: settings[id],
    }));
}
