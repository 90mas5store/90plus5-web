import { headers } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import type { AdminLogAction } from '@/lib/config/adminLog';

async function currentIp(): Promise<string | null> {
    try {
        const list = await headers();
        return list.get('x-forwarded-for')?.split(',')[0].trim() || list.get('x-real-ip');
    } catch {
        return null; // Fuera de una petición (pruebas, tareas programadas)
    }
}

/** Deja constancia de una acción. Lanza un error si no se pudo guardar. */
export async function writeAdminLog(adminEmail: string, action: AdminLogAction, details: Record<string, unknown>): Promise<void> {
    const { error } = await createAdminClient()
        .from('admin_logs')
        .insert({ admin_email: adminEmail, action, details, ip_address: await currentIp() });
    if (error) throw new Error(`No se pudo guardar el registro de actividad: ${error.message}`);
}

/** Para cambios que ya quedaron hechos: si el registro falla, no se da por fallido el cambio. */
export async function tryAdminLog(admin: { id: string; email?: string }, action: AdminLogAction, details: Record<string, unknown>): Promise<void> {
    try {
        await writeAdminLog(admin.email ?? admin.id, action, details);
    } catch (error) {
        console.error('[registro de actividad]', action, error);
    }
}
