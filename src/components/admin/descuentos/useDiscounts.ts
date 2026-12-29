import { useState } from 'react';
import toast from 'react-hot-toast';
import { createDiscountCode, deleteDiscountCode, toggleDiscountCode, updateDiscountCode } from '@/app/admin/discount-actions';
import { useLoaded } from '@/hooks/useLoaded';
import { createClient } from '@/lib/supabase/client';
import { toPayload, type DiscountCode, type DiscountForm } from './types';

const OFFLINE = 'No se pudo. Revisá tu conexión.';

async function loadCodes(): Promise<DiscountCode[]> {
    const { data, error } = await createClient().from('discount_codes').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
}

export function useDiscounts() {
    const { data: codes, setData: setCodes, state, load } = useLoaded(loadCodes);
    const [saving, setSaving] = useState(false);

    /** Corre la acción y avisa cómo salió. */
    const run = async (action: ReturnType<typeof createDiscountCode>, message: string) => {
        try {
            const result = await action;
            if (result.success === false) {
                toast.error(result.error);
                return false;
            }
            toast.success(message);
            return true;
        } catch {
            toast.error(OFFLINE);
            return false;
        }
    };

    const save = async (form: DiscountForm) => {
        setSaving(true);
        const saved = await run(form.id ? updateDiscountCode(form.id, toPayload(form)) : createDiscountCode(toPayload(form)), form.id ? 'Cupón guardado' : 'Cupón creado');
        if (saved) await load();
        setSaving(false);
        return saved;
    };

    const toggle = async ({ id }: DiscountCode, active: boolean) => {
        const show = (value: boolean) => setCodes((prev) => prev.map((code) => (code.id === id ? { ...code, active: value } : code)));
        show(active);
        if (!(await run(toggleDiscountCode(id, active), active ? 'Cupón encendido' : 'Cupón apagado'))) show(!active);
    };

    const remove = async (id: string) => {
        if (await run(deleteDiscountCode(id), 'Cupón borrado')) setCodes((prev) => prev.filter((code) => code.id !== id));
    };

    return { codes: codes ?? [], state, saving, load, save, toggle, remove };
}
