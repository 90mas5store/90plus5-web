'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import HomeVersions from '@/components/home/HomeVersions';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormFooter from '@/components/admin/ui/FormFooter';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Switch from '@/components/admin/ui/Switch';
import { LABEL, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { useSettingsForm } from '@/hooks/useSettingsForm';
import { DEFAULT_HOME_STYLES_SETTINGS as DEFAULTS, type HomeStylesSettings, type StyleCardConfig } from '@/lib/homeStylesSettings';

const CARD_KEYS = ['card1', 'card2', 'card3'] as const;
/** React 18 no conoce `inert`: hay que pasarlo vacío, como en HTML. */
const INERT = '' as unknown as boolean;
type CardKey = (typeof CARD_KEYS)[number];

/** Los tres accesos por tipo de camisa que salen en la portada. */
export default function HomeStylesScreen() {
    const { form, setForm, state, saving, updatedAt, load, save } = useSettingsForm<HomeStylesSettings>({
        endpoint: '/api/admin/settings/home-styles',
        initial: DEFAULTS,
        saved: 'Versiones guardadas',
        read: (data) => ({
            enabled: data.enabled ?? true,
            title: data.title || DEFAULTS.title,
            subtitle: data.subtitle || DEFAULTS.subtitle,
            card1: { ...DEFAULTS.card1, ...data.card1 },
            card2: { ...DEFAULTS.card2, ...data.card2 },
            card3: { ...DEFAULTS.card3, ...data.card3 },
        }),
    });
    const [isResetting, setIsResetting] = useState(false);

    const set = (patch: Partial<HomeStylesSettings>) => setForm((prev) => ({ ...prev, ...patch }));
    const setCard = (key: CardKey, patch: Partial<StyleCardConfig>) => setForm((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));

    return (
        <section className={CARD}>
            <SectionHeader title="Versiones en la portada" description="Los tres botones que llevan a cada tipo de camisa." />
            {state === 'loading' && <ListLoading label="Cargando las versiones" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        save(form);
                    }}
                    className="grid gap-5"
                >
                    <Switch label="Mostrar en la portada" checked={form.enabled} onChange={(enabled) => set({ enabled })} />

                    {form.enabled && (
                        <div>
                            <p className={LABEL}>Así se ve en la portada</p>
                            {/* Es la sección de la tienda: sus enlaces no se abren desde acá */}
                            <div inert={INERT} className="mt-2 rounded-2xl border border-white/[0.08] bg-[#07080a]">
                                <HomeVersions settings={form} />
                            </div>
                        </div>
                    )}

                    <Field label="Título">
                        {(id) => <input id={id} required maxLength={80} value={form.title} onChange={(event) => set({ title: event.target.value })} className={CONTROL} />}
                    </Field>

                    <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                        {CARD_KEYS.map((key, index) => (
                            <li key={key} className="grid gap-4 py-4 sm:grid-cols-2">
                                <Field label={`Botón ${index + 1}`}>
                                    {(id) => <input id={id} required maxLength={60} value={form[key].title} onChange={(event) => setCard(key, { title: event.target.value })} className={CONTROL} />}
                                </Field>
                                <Field label="A dónde lleva">
                                    {(id) => <input id={id} required value={form[key].href} onChange={(event) => setCard(key, { href: event.target.value })} placeholder={DEFAULTS[key].href} className={CONTROL} />}
                                </Field>
                            </li>
                        ))}
                    </ul>

                    <FormFooter saving={saving} updatedAt={updatedAt}>
                        <button type="button" onClick={() => setIsResetting(true)} className={TEXT_BUTTON}>
                            Volver a los textos recomendados
                        </button>
                    </FormFooter>
                </form>
            )}
            <ConfirmDialog
                open={isResetting}
                title="¿Volver a los textos recomendados?"
                message="Se cambian los textos de esta pantalla. En la tienda no cambia nada hasta que guardés."
                confirmLabel="Cambiarlos"
                onConfirm={() => {
                    setForm(DEFAULTS);
                    setIsResetting(false);
                    toast.success('Textos cambiados. Falta guardar.');
                }}
                danger={false}
                onCancel={() => setIsResetting(false)}
            />
        </section>
    );
}
