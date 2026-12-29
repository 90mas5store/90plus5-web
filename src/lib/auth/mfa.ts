import type { User } from '@supabase/supabase-js';

type WithFactors = Pick<User, 'factors'>;

/** El usuario ya activó la verificación en dos pasos. */
export const hasSecondFactor = (user: WithFactors) => (user.factors ?? []).some((factor) => factor.status === 'verified');

function readAssuranceLevel(accessToken: string | undefined): string | null {
    try {
        const payload = accessToken!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return (JSON.parse(atob(payload)) as { aal?: string }).aal ?? null;
    } catch {
        return null;
    }
}

/**
 * Entró con contraseña, pero todavía debe el código de su app.
 * `user` y `accessToken` tienen que venir de `getUser()`, que valida el token contra Supabase.
 * La base aplica la misma regla en `is_admin()`; esto solo decide a qué página mandarlo.
 */
export const isSecondFactorPending = (user: WithFactors, accessToken: string | undefined) =>
    hasSecondFactor(user) && readAssuranceLevel(accessToken) !== 'aal2';
