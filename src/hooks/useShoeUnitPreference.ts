'use client';

import { useLocalStorageValue } from './useLocalStorageValue';
import type { ShoeSizeSystem } from '@/lib/utils/shoeSizes';

/** Clave única donde se recuerda la unidad de talla de calzado preferida. */
export const SHOE_UNIT_STORAGE_KEY = '90plus5_shoe_unit';

/**
 * Unidad de talla de calzado (US/EU) recordada en el navegador y compartida
 * entre el filtro del catálogo y la ficha de producto.
 */
export function useShoeUnitPreference(): [ShoeSizeSystem, (next: ShoeSizeSystem) => void] {
    const [saved, setSaved] = useLocalStorageValue(SHOE_UNIT_STORAGE_KEY);
    const unit: ShoeSizeSystem = saved === 'EU' ? 'EU' : 'US';
    return [unit, setSaved];
}
