import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

/**
 * Devuelve el usuario de la sesión solo si es administrador (`is_admin`), o null.
 *
 * Toda server action del admin debe llamarlo antes de usar `createAdminClient()`:
 * las actions son endpoints públicos y tener sesión no equivale a ser admin.
 */
export async function getAdminUser(): Promise<User | null> {
    const supabase = await createClient();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) return null;

    const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin');
    if (adminError || isAdmin !== true) return null;

    return user;
}
