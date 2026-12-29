'use client';

import { useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';

interface ActionResult {
    success: boolean;
    error?: string | null;
}

/**
 * Guardar desde una ventana: no deja enviar dos veces, dice si falló y por qué,
 * y solo entonces sigue con lo que toca al terminar bien.
 */
export function useSubmit() {
    const toast = useToastMessage();
    const [saving, setSaving] = useState(false);

    const submit = async <T extends ActionResult>(send: () => Promise<T>, onSaved: (result: T) => void) => {
        if (saving) return;
        setSaving(true);
        try {
            const result = await send();
            if (result.success) onSaved(result);
            else toast.error(result.error || 'No se pudo guardar');
        } catch {
            toast.error('Se cortó la conexión. Revisá si quedó guardado antes de probar de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    return { saving, submit };
}
