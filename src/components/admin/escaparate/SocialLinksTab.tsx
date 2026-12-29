'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CARD, CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormFooter from '@/components/admin/ui/FormFooter';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { NOTICE } from '@/components/admin/ui/styles';
import useToastMessage from '@/hooks/useToastMessage';
import { SOCIAL_NETWORKS, socialSettingsSchema, type SocialSettings } from '@/lib/config/socialLinks';

/** Enlaces de las redes y textos de la franja "Seguinos". */
export default function SocialLinksTab() {
    const toast = useToastMessage();
    const router = useRouter();
    const [settings, setSettings] = useState<SocialSettings | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [saving, setSaving] = useState(false);

    const load = useCallback(() => {
        setLoadError(false);
        fetch('/api/admin/settings/social')
            .then(async (res) => {
                if (!res.ok) throw new Error();
                setSettings(((await res.json()) as { settings: SocialSettings }).settings);
            })
            .catch(() => setLoadError(true));
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    if (!settings) {
        return <section className={CARD}>{loadError ? <LoadFailed onRetry={load} /> : <ListLoading label="Cargando las redes" />}</section>;
    }

    const parsed = socialSettingsSchema.safeParse(settings);
    const update = (patch: Partial<SocialSettings>) => setSettings({ ...settings, ...patch });

    const handleSave = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!parsed.success) return;
        setSaving(true);
        try {
            const res = await fetch('/api/admin/settings/social', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(parsed.data),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setSettings(data.settings);
            toast.success('Redes sociales guardadas');
            router.refresh();
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudieron guardar las redes sociales');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSave} className={CARD}>
            <SectionHeader title="Redes sociales" description="Salen en la portada, en la confirmación del pedido y en el pie. Dejá un enlace vacío para ocultar esa red." />
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Título de la franja">
                    {(id) => <input id={id} required maxLength={40} value={settings.title} onChange={(e) => update({ title: e.target.value })} className={CONTROL} />}
                </Field>
                {SOCIAL_NETWORKS.map(({ id: network, label, host }) => (
                    <Field key={network} label={label}>
                        {(id) => (
                            <input
                                id={id}
                                inputMode="url"
                                autoComplete="off"
                                placeholder={`https://www.${host}/tu-perfil`}
                                value={settings[network]}
                                onChange={(e) => update({ [network]: e.target.value })}
                                className={CONTROL}
                            />
                        )}
                    </Field>
                ))}
            </div>
            <div className="mt-5">
                <FormFooter saving={saving} disabled={!parsed.success} submitLabel="Guardar redes">
                    {!parsed.success && <p role="alert" className={NOTICE}>{parsed.error.issues[0]?.message}</p>}
                </FormFooter>
            </div>
        </form>
    );
}
