import type { Product } from '@/lib/types';

/** Precio en lempiras, sin símbolo. Los decimales solo aparecen cuando existen. */
export function formatPrice(value: number): string {
    return value.toLocaleString('es-HN', {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
    });
}

/** Las versiones activas cuestan distinto: el precio de la tarjeta es el menor, así que se anuncia con "Desde". */
export function hasPriceRange({ product_variants }: Pick<Product, 'product_variants'>): boolean {
    return new Set((product_variants ?? []).filter((v) => v.active).map((v) => v.price)).size > 1;
}
