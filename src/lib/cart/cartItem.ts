import type { CartItem } from '@/context/CartContext';
import { convertShoeSizeLabel } from '@/lib/utils/shoeSizes';
import { formatVersionLabel, isStandardVersion } from '@/lib/products/versionLabel';

/** Mismo artículo con la misma configuración: se suma la cantidad en vez de repetir la línea. */
export function isSameCartItem(a: CartItem, b: CartItem): boolean {
    return (
        a.id === b.id &&
        a.talla === b.talla &&
        a.version === b.version &&
        a.parche === b.parche &&
        a.dorsalNumero === b.dorsalNumero &&
        a.dorsalNombre === b.dorsalNombre
    );
}

export const cartItemKey = (item: CartItem): string =>
    [item.id, item.talla, item.version, item.parche, item.dorsalNumero, item.dorsalNombre].join('|');

/** "M", o "9 US (42.5 EU)" en calzado. */
export function formatCartSize(item: Pick<CartItem, 'talla' | 'tipo' | 'equipo'>, label = item.talla): string {
    if (item.tipo !== 'calzado' || !label) return label;
    const shoe = convertShoeSizeLabel(label, 'US', undefined, item.equipo);
    return shoe.isShoeNumeric ? `${shoe.usLabel} US (${shoe.euLabel} EU)` : label;
}

export const formatDorsal = (item: Pick<CartItem, 'dorsalNumero' | 'dorsalNombre'>): string =>
    [item.dorsalNumero, item.dorsalNombre].filter(Boolean).join(' ');

/** Versión, color, parche y dorsal, listos para unir con "·". La talla va aparte porque se puede cambiar. */
export function describeCartItem(item: CartItem): string[] {
    const dorsal = formatDorsal(item);
    return [
        isStandardVersion(item.version) ? '' : `Versión ${formatVersionLabel(item.version)}`,
        item.color ? `Color ${item.color}` : '',
        item.parche ? `Parche ${item.parche}` : '',
        dorsal ? `Dorsal ${dorsal}` : '',
    ].filter(Boolean);
}

/** Mensaje de WhatsApp con el carrito ya escrito. */
export function buildCartHelpMessage(items: CartItem[]): string {
    const lines = items.map(
        (item) => `• ${[`${item.equipo} ${item.modelo}`, `Talla ${formatCartSize(item)}`, ...describeCartItem(item)].join(' · ')} x${item.cantidad}`
    );
    return ['¡Hola! Tengo una duda con mi pedido:', ...lines].join('\n');
}
