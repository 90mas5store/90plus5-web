import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

interface Options<T> {
    /** Ruta del admin que lee con GET y guarda con POST. */
    endpoint: string;
    initial: T;
    /** Convierte la respuesta en el formulario, completando lo que falte. */
    read: (data: any) => T;
    /** Qué decir al guardar. */
    saved: string;
}

/** Una pantalla de ajustes: carga, edita y guarda. Si no carga, no hay nada para editar ni para pisar. */
export function useSettingsForm<T>(options: Options<T>) {
    const [form, setForm] = useState<T>(options.initial);
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [saving, setSaving] = useState(false);
    const [updatedAt, setUpdatedAt] = useState<string | null>(null);
    const latest = useRef(options);
    latest.current = options;

    const load = useCallback(async () => {
        setState('loading');
        try {
            const res = await fetch(latest.current.endpoint);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setForm(latest.current.read(data));
            setUpdatedAt(data.updated_at ?? null);
            setState('ready');
        } catch (error) {
            console.error(`No se pudo cargar ${latest.current.endpoint}:`, error);
            setState('failed');
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const save = async (body: unknown) => {
        setSaving(true);
        try {
            const res = await fetch(options.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error);
            setUpdatedAt(data.updated_at ?? new Date().toISOString());
            toast.success(options.saved);
            return true;
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudo guardar. Probá de nuevo.');
            return false;
        } finally {
            setSaving(false);
        }
    };

    return { form, setForm, state, saving, updatedAt, load, save };
}
