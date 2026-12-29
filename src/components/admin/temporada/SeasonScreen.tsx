'use client';

import MenuCard from '@/components/header/MenuCard';
import { CARD, CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormFooter from '@/components/admin/ui/FormFooter';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { LABEL } from '@/components/admin/ui/styles';
import { DEFAULT_SEASON_SETTINGS } from '@/lib/config/seasonDefaults';
import { buttonClass } from '@/lib/ui/button';
import { useSeasonForm } from './useSeasonForm';

/** La temporada actual y la tarjeta que sale en el menú de categorías de la computadora. */
export default function SeasonScreen() {
    const { form, state, saving, updatedAt, set, setSeason, load, save } = useSeasonForm();
    const text = (key: 'badge' | 'title' | 'subtitle' | 'buttonText') => form[key].trim() || DEFAULT_SEASON_SETTINGS[key];

    return (
        <section className={CARD}>
            <SectionHeader
                title="Temporada"
                description="Es la tarjeta del menú de categorías en la computadora. Su botón lleva al catálogo con las camisas de esa temporada."
            />
            {state === 'loading' && <ListLoading label="Cargando la temporada" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        save();
                    }}
                    className="grid gap-5"
                >
                    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
                        <div className="grid content-start gap-4 sm:grid-cols-2">
                            <Field label="Temporada actual" hint="Tiene que estar escrita igual que en los productos.">
                                {(id) => <input id={id} required value={form.season} onChange={(event) => setSeason(event.target.value)} className={CONTROL} />}
                            </Field>
                            <Field label="Etiqueta">
                                {(id) => <input id={id} value={form.badge} onChange={(event) => set({ badge: event.target.value })} placeholder={DEFAULT_SEASON_SETTINGS.badge} className={CONTROL} />}
                            </Field>
                            <Field label="Título" hint="Cambia solo con la temporada, salvo que escribás uno propio.">
                                {(id) => <input id={id} value={form.title} onChange={(event) => set({ title: event.target.value })} placeholder={DEFAULT_SEASON_SETTINGS.title} className={CONTROL} />}
                            </Field>
                            <Field label="Texto del botón">
                                {(id) => <input id={id} value={form.buttonText} onChange={(event) => set({ buttonText: event.target.value })} placeholder={DEFAULT_SEASON_SETTINGS.buttonText} className={CONTROL} />}
                            </Field>
                            <Field label="Frase" className="sm:col-span-2">
                                {(id) => <textarea id={id} rows={2} value={form.subtitle} onChange={(event) => set({ subtitle: event.target.value })} placeholder={DEFAULT_SEASON_SETTINGS.subtitle} className={CONTROL} />}
                            </Field>
                        </div>
                        <div>
                            <p className={`mb-2 ${LABEL}`}>Así se ve en el menú</p>
                            <MenuCard badge={text('badge')} title={text('title')} text={text('subtitle')}>
                                <span className={buttonClass('primary', 'sm', 'w-full')}>{text('buttonText')}</span>
                            </MenuCard>
                        </div>
                    </div>
                    <FormFooter saving={saving} updatedAt={updatedAt} />
                </form>
            )}
        </section>
    );
}
