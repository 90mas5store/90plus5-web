'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminAuthCard from '@/components/admin/security/AdminAuthCard';
import PasswordInput from '@/components/admin/security/PasswordInput';
import { PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import useToastMessage from '@/hooks/useToastMessage';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { createClient } from '@/lib/supabase/client';

const MIN_LENGTH = 8;
const isStrong = (password: string) => password.length >= MIN_LENGTH && [/[A-Z]/, /[a-z]/, /[0-9]/].every((kind) => kind.test(password));

export default function UpdatePasswordPage() {
    const router = useRouter();
    const toast = useToastMessage();
    const [supabase] = useState(createClient);
    const [access, setAccess] = useState<'checking' | 'allowed' | 'denied'>('checking');
    const [password, setPassword] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // El middleware ya protege la página; esto evita mostrar el formulario a quien no es del equipo
    useEffect(() => {
        let active = true;
        const check = async () => {
            const { data, error: userError } = await supabase.auth.getUser();
            if (userError || !data.user) return false;
            const { data: role } = await supabase.rpc('get_my_admin_role');
            return Boolean(role);
        };
        check()
            .catch(() => false)
            .then((allowed) => active && setAccess(allowed ? 'allowed' : 'denied'));
        return () => {
            active = false;
        };
    }, [supabase]);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!isStrong(password)) return setError(`Usá al menos ${MIN_LENGTH} caracteres, con mayúsculas, minúsculas y números.`);
        setSaving(true);
        setError(null);
        const { error: failure } = await supabase.auth.updateUser({ password });
        if (failure) {
            console.error('[contraseña]', failure);
            setError(failure.code === 'same_password' ? 'Es la misma que ya tenías. Elegí otra.' : 'No se pudo guardar la contraseña. Probá de nuevo.');
            setSaving(false);
            return;
        }
        toast.success('Contraseña guardada');
        router.push(ADMIN_ROUTES.home);
    };

    if (access === 'denied') {
        return (
            <AdminAuthCard title="No tenés acceso" description="Pedile a quien administra la tienda que te dé acceso al panel.">
                <Link href={ADMIN_ROUTES.login} className={`${SECONDARY} min-h-11 w-full`}>
                    Ir al inicio de sesión
                </Link>
            </AdminAuthCard>
        );
    }
    return (
        <AdminAuthCard title="Elegí tu contraseña" description="La vas a usar cada vez que entrés al panel.">
            <form onSubmit={submit} className="space-y-4">
                <Field label="Contraseña nueva" hint={`Mínimo ${MIN_LENGTH} caracteres, con mayúsculas, minúsculas y números.`}>
                    {(id) => <PasswordInput id={id} autoComplete="new-password" value={password} onChange={setPassword} />}
                </Field>
                {error && (
                    <p role="alert" className="text-sm text-rose-400">
                        {error}
                    </p>
                )}
                <button type="submit" disabled={saving || access === 'checking'} className={`${PRIMARY} min-h-11 w-full`}>
                    {access === 'checking' ? 'Revisando tu acceso…' : saving ? 'Guardando…' : 'Guardar y entrar'}
                </button>
            </form>
        </AdminAuthCard>
    );
}
