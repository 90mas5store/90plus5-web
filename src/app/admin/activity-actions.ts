'use server'

import { z } from 'zod';
import { getAdminUser } from '@/lib/auth/getAdminUser';
import { writeAdminLog } from '@/lib/audit/writeAdminLog';
import { CLIENT_LOG_ACTIONS, type ClientLogAction } from '@/lib/config/adminLog';

const schema = z.object({
    action: z.enum(CLIENT_LOG_ACTIONS),
    details: z.record(z.string().max(60), z.string().max(300)),
});

/** Registra acciones que todavía se guardan desde el navegador. Quién la hizo lo decide la sesión, no el navegador. */
export async function recordAdminActivityAction(action: ClientLogAction, details: Record<string, string>) {
    const user = await getAdminUser();
    if (!user) return { success: false, error: 'No autorizado' };

    const parsed = schema.safeParse({ action, details });
    if (!parsed.success) return { success: false, error: 'Datos inválidos' };

    try {
        await writeAdminLog(user.email ?? user.id, parsed.data.action, parsed.data.details);
        return { success: true };
    } catch (error) {
        console.error('[registro de actividad]', error);
        return { success: false, error: 'No se pudo guardar el registro' };
    }
}
