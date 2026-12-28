'use client';

import { subscribeToWindowEvents, useClientValue } from '@/hooks/useClientValue';
import { CONSENT_CHANGED_EVENT, getConsentLevel, type ConsentLevel } from '@/lib/privacy/consent';

const subscribe = subscribeToWindowEvents(CONSENT_CHANGED_EVENT, 'storage');

/**
 * Permiso de medición actual. En el servidor devuelve "pending" (desconocido)
 * para no mostrar ni ocultar nada antes de hidratar.
 */
export function useConsentLevel(): ConsentLevel | 'pending' {
    return useClientValue<ConsentLevel | 'pending'>(getConsentLevel, 'pending', subscribe);
}
