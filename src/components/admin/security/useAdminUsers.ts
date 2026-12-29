import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';

export type AdminRole = 'admin' | 'super_admin';

export interface AdminUser {
    id: string;
    email: string;
    created_at: string;
    role?: AdminRole | null;
}

export interface NewAdmin {
    email: string;
    password: string;
    role: AdminRole;
}

/** Quién puede entrar al panel. Solo un súper administrador agrega o quita. */
export function useAdminUsers() {
    const [supabase] = useState(createClient);
    const [admins, setAdmins] = useState<AdminUser[]>([]);
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        const { data, error } = await supabase.from('admin_whitelist').select('id, email, role, created_at').order('created_at', { ascending: true });
        if (error) {
            console.error('No se pudo cargar quién tiene acceso:', error);
            setState('failed');
            return;
        }
        setAdmins(data as AdminUser[]);
        setState('ready');
    }, [supabase]);

    useEffect(() => {
        load();
    }, [load]);

    const add = async ({ email, password, role }: NewAdmin) => {
        setSaving(true);
        try {
            const res = await fetch('/api/admin/invite', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, role, password: password || undefined }),
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.error);
            toast.success(result.message);
            await load();
            return true;
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudo dar acceso');
            return false;
        } finally {
            setSaving(false);
        }
    };

    const remove = async (id: string) => {
        // Sin permiso no hay error: vuelven cero filas
        const { data, error } = await supabase.from('admin_whitelist').delete().eq('id', id).select('id');
        if (error || !data?.length) {
            toast.error(error ? 'No se pudo quitar el acceso' : 'Solo un súper administrador puede quitar accesos');
            return;
        }
        toast.success('Acceso quitado');
        setAdmins((prev) => prev.filter((admin) => admin.id !== id));
    };

    return { admins, state, saving, load, add, remove };
}
