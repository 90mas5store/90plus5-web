'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Save } from 'lucide-react';
import useToastMessage from '@/hooks/useToastMessage';
import { SOCIAL_NETWORKS, socialSettingsSchema, type SocialSettings } from '@/lib/config/socialLinks';

const INPUT =
    'w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all';
const LABEL = 'block text-xs font-bold text-white mb-1.5';

/** Enlaces de las redes y textos de la franja "Seguinos". */
export default function SocialLinksTab() {
    const toast = useToastMessage();
    const router = useRouter();
    const [settings, setSettings] = useState<SocialSettings | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetch('/api/admin/settings/social')
            .then(async (res) => {
                if (!res.ok) throw new Error();
                setSettings(((await res.json()) as { settings: SocialSettings }).settings);
            })
            .catch(() => setLoadError(true));
    }, []);

    if (loadError) {
        return (
            <p className="py-10 text-center text-sm text-neutral-400">
                No se pudieron cargar las redes sociales. Recargá la página para intentarlo de nuevo.
            </p>
        );
    }
    if (!settings) {
        return <Loader2 className="w-6 h-6 mx-auto my-10 animate-spin text-neutral-400" aria-label="Cargando" />;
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
        <form
            onSubmit={handleSave}
            className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent"
        >
            <div className="pb-3.5 border-b border-white/[0.06] mb-4">
                <h2 className="text-base font-extrabold text-white">Redes sociales</h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                    Aparecen en el inicio, en la confirmación del pedido y en el pie de página. Dejá un enlace vacío para
                    ocultar esa red.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label htmlFor="social-title" className={LABEL}>Título de la franja</label>
                    <input id="social-title" required maxLength={40} value={settings.title} onChange={(e) => update({ title: e.target.value })} className={INPUT} />
                </div>
                <div>
                    <label htmlFor="social-text" className={LABEL}>Texto de la franja</label>
                    <input id="social-text" maxLength={90} value={settings.text} onChange={(e) => update({ text: e.target.value })} className={INPUT} />
                </div>
                {SOCIAL_NETWORKS.map(({ id, label, host }) => (
                    <div key={id}>
                        <label htmlFor={`social-${id}`} className={LABEL}>{label}</label>
                        <input
                            id={`social-${id}`}
                            inputMode="url"
                            autoComplete="off"
                            placeholder={`https://www.${host}/tu-perfil`}
                            value={settings[id]}
                            onChange={(e) => update({ [id]: e.target.value })}
                            className={INPUT}
                        />
                    </div>
                ))}
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                {!parsed.success && (
                    <p role="alert" className="text-xs text-rose-400">{parsed.error.issues[0]?.message}</p>
                )}
                <button
                    type="submit"
                    disabled={saving || !parsed.success}
                    className="inline-flex items-center justify-center gap-2 bg-white text-black font-extrabold hover:bg-neutral-200 active:scale-[0.98] rounded-xl px-4 py-2.5 text-xs sm:text-sm transition-all shadow-sm disabled:opacity-50"
                >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Guardar redes
                </button>
            </div>
        </form>
    );
}
