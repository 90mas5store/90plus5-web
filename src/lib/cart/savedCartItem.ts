import type { CartItem } from '@/context/CartContext';

/** Del carrito del navegador a lo que se guarda: solo qué eligió, sin nombres ni precios. */
export function toSavedCartItem(item: CartItem) {
    return {
        product_id: item.id,
        variant_id: item.variant_id,
        size_id: item.size_id || null,
        patch_id: item.patch_id || null,
        player_id: item.player_id || null,
        quantity: item.cantidad,
        number: item.dorsalNumero || '',
        name: item.dorsalNombre || '',
    };
}
