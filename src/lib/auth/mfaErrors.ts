/** Errores de Supabase al usar la app de autenticación, dichos para el admin. */
export function mfaErrorMessage(error: { code?: string; message?: string; status?: number }): string {
    if (error.code === 'mfa_verification_failed' || error.code === 'mfa_challenge_expired') {
        return 'El código no es correcto o ya venció. Probá con el que muestra tu app ahora.';
    }
    if (error.status === 429) return 'Hiciste muchos intentos. Esperá un minuto y probá de nuevo.';
    if (error.code === 'mfa_factor_name_conflict') return 'Ya tenés un dispositivo con ese nombre. Usá otro.';
    if (error.code === 'insufficient_aal') return 'Volvé a entrar con tu código para hacer este cambio.';
    if (error.code === 'mfa_totp_enroll_not_enabled' || error.code === 'mfa_totp_verify_not_enabled') {
        return 'La verificación en dos pasos está desactivada en Supabase (Authentication → Multi-Factor).';
    }
    return 'No se pudo completar. Revisá tu conexión y probá de nuevo.';
}
