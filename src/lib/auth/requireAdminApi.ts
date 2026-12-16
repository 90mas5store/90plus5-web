import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * Verifica que la petición venga de un admin autenticado.
 * Devuelve una respuesta de error lista para retornar, o null si está autorizado.
 */
export async function requireAdminApi(): Promise<NextResponse | null> {
    const supabase = await createClient();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const { data: isAdmin } = await supabase.rpc('is_admin');
    if (!isAdmin) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    return null;
}
