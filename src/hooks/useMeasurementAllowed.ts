'use client';

import { useClientValue } from '@/hooks/useClientValue';
import { useConsentLevel } from '@/hooks/useConsentLevel';
import { isAnalyticsExcluded } from '@/lib/analytics/exclusion';

/** El cliente aceptó la medición y este dispositivo no es del equipo de la tienda. */
export function useMeasurementAllowed(): boolean {
    const consent = useConsentLevel();
    // En el servidor se asume excluido: no se carga nada hasta saberlo en el navegador
    const excluded = useClientValue(isAnalyticsExcluded, true);
    return consent === 'all' && !excluded;
}
