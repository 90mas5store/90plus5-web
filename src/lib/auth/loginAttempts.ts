/** Freno a quien prueba contraseñas desde el formulario. El límite de verdad lo pone Supabase. */
const STORAGE_KEY = 'admin_login_attempts';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

interface Attempts {
    count: number;
    firstAttemptAt: number;
}

const NONE: Attempts = { count: 0, firstAttemptAt: 0 };

function read(): Attempts {
    try {
        const saved: Attempts = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? NONE;
        return Date.now() - saved.firstAttemptAt > LOCKOUT_MS ? NONE : saved;
    } catch {
        return NONE;
    }
}

/** Minutos que faltan para volver a probar; 0 si ya se puede. */
export function lockedMinutes(): number {
    const { count, firstAttemptAt } = read();
    return count < MAX_ATTEMPTS ? 0 : Math.max(0, Math.ceil((firstAttemptAt + LOCKOUT_MS - Date.now()) / 60_000));
}

/** Anota un intento fallido y devuelve cuántos quedan. */
export function recordFailedAttempt(): number {
    const { count, firstAttemptAt } = read();
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ count: count + 1, firstAttemptAt: firstAttemptAt || Date.now() }));
    return Math.max(0, MAX_ATTEMPTS - count - 1);
}

export const clearAttempts = () => sessionStorage.removeItem(STORAGE_KEY);
