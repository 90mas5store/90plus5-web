'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import AdminAuthCard from '@/components/admin/security/AdminAuthCard';
import PasswordInput from '@/components/admin/security/PasswordInput';
import { CONTROL, PRIMARY } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import { clearAttempts, lockedMinutes, recordFailedAttempt } from '@/lib/auth/loginAttempts';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { createClient } from '@/lib/supabase/client';
import { countOf } from '@/lib/utils';

const NO_CONNECTION = 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.';
const lockedMessage = (minutes: number) => `Demasiados intentos. Esperá ${countOf(minutes, 'minuto')} antes de probar de nuevo.`;

export default function AdminLogin() {
    const router = useRouter();
    const [supabase] = useState(createClient);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    /** Por qué no entró, o null si entró. */
    const signIn = async (): Promise<string | null> => {
        const locked = lockedMinutes();
        if (locked > 0) return lockedMessage(locked);
        const { error: failure } = await supabase.auth.signInWithPassword({ email, password });
        if (!failure) return null;
        const left = recordFailedAttempt();
        if (left === 0) return lockedMessage(lockedMinutes());
        if (/fetch|network/i.test(failure.message)) return NO_CONNECTION;
        const reason = failure.message.includes('Invalid login') ? 'El correo o la contraseña no coinciden.' : 'No se pudo entrar. Probá de nuevo en un momento.';
        return left <= 2 ? `${reason} Te quedan ${countOf(left, 'intento')}.` : reason;
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        const problem = await signIn().catch(() => NO_CONNECTION);
        if (problem) {
            setError(problem);
            setBusy(false);
            return;
        }
        clearAttempts();
        router.push(ADMIN_ROUTES.home);
        router.refresh();
    };

    return (
        <AdminAuthCard title="Entrar al panel" description="Con el correo y la contraseña de tu acceso.">
            <form onSubmit={submit} className="space-y-4">
                <Field label="Correo">
                    {(id) => <input id={id} type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className={CONTROL} />}
                </Field>
                <Field label="Contraseña">{(id) => <PasswordInput id={id} autoComplete="current-password" value={password} onChange={setPassword} />}</Field>
                {error && (
                    <p role="alert" className="text-sm text-rose-400">
                        {error}
                    </p>
                )}
                <button type="submit" disabled={busy} className={`${PRIMARY} min-h-11 w-full`}>
                    {busy ? 'Entrando…' : 'Entrar'}
                </button>
            </form>
        </AdminAuthCard>
    );
}
