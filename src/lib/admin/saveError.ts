export const SAVE_FAILED = 'No se pudo guardar. Probá de nuevo.';
const NO_CONNECTION = 'No hay conexión. Revisá tu internet y probá de nuevo.';

/** Códigos de Postgres que sí le dicen algo a quien usa el panel. */
const BY_CODE: Record<string, string> = {
    '23505': 'Ya existe otro igual. Cambiale el nombre o el enlace.',
    '23503': 'Se está usando en otra parte, así que no se puede borrar.',
    '42501': 'Tu acceso no permite hacer este cambio.',
};

/** Qué decirle a la persona cuando algo no se guardó. El detalle técnico queda en la consola. */
export function saveErrorMessage(error: unknown, fallback = SAVE_FAILED): string {
    console.error('[guardar]', error);
    const { code, message = '' } = (error ?? {}) as { code?: string; message?: string };
    if (/failed to fetch|network/i.test(message)) return NO_CONNECTION;
    if (code !== undefined) return BY_CODE[code] ?? fallback;
    // Sin código, el mensaje lo escribimos nosotros
    return error instanceof Error && !(error instanceof TypeError) && message ? message : fallback;
}
