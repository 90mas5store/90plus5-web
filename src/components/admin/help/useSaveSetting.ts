'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import useToastMessage from '@/hooks/useToastMessage';

/** Guarda una parte de Ayuda y Contacto y avisa el resultado. Devuelve la respuesta, o null si falló. */
export function useSaveSetting<T>(method: 'POST' | 'PUT', successMessage: string) {
    const toast = useToastMessage();
    const router = useRouter();
    const [saving, setSaving] = useState(false);

    const save = async (body: unknown): Promise<T | null> => {
        setSaving(true);
        try {
            const res = await fetch('/api/admin/settings/help', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            toast.success(successMessage);
            router.refresh();
            return data as T;
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudo guardar');
            return null;
        } finally {
            setSaving(false);
        }
    };

    return { save, saving };
}
