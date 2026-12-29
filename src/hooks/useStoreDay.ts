import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { useClientValue } from './useClientValue';

const today = () => formatDateKeyInStoreTz(new Date());

/**
 * Día de hoy en Honduras. Arranca con el del servidor (la portada se guarda un rato) y se corrige
 * en el navegador, sin que React se queje si cambió el día entre uno y otro.
 */
export function useStoreDay(serverDay: string): Date {
    // Mediodía UTC: cae en ese mismo día en Honduras
    return new Date(`${useClientValue(today, serverDay)}T12:00:00Z`);
}
