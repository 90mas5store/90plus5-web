'use client';

import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { useClientValue } from '@/hooks/useClientValue';
import { formatArrivalWindow } from '@/lib/config/orderCycle';

/**
 * Fechas estimadas de llegada ("26 ene – 9 feb"). Null en el HTML del servidor:
 * depende del día de hoy y una página guardada en caché mostraría fechas viejas.
 */
export function useArrivalWindow(): string | null {
    const policy = useOrderPolicy();
    return useClientValue<string | null>(() => formatArrivalWindow(policy), null);
}
