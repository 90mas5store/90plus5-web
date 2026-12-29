'use client';

import { useState } from 'react';
import { INPUT } from '@/components/admin/surfaces';
import type { CatalogItem } from '@/types/adminProduct';
import { PRODUCT_AUDIENCES } from '@/lib/products/audiences';
import ModelGroupField from '../ModelGroupField';
import ProductColorField from '../ProductColorField';
import QuickCreateModal from '../QuickCreateModal';
import type { ProductForm } from '../useProductForm';
import Field from '@/components/admin/ui/Field';
import FormSection from '@/components/admin/ui/FormSection';
import PickerField from '@/components/admin/ui/PickerField';
import { FIELD_HEIGHT, NOTICE, TEXT_BUTTON } from '@/components/admin/ui/styles';

const CONTROL = `${INPUT} ${FIELD_HEIGHT} !text-base sm:!text-sm`;
const SEASON_IN_NAME = /\b(19\d\d|20\d\d)(\s*[/-\s]\s*\d{2,4})?\b/;

/** Lo que se puede elegir: sin lo que está en la papelera, salvo que el producto ya lo tenga. */
const available = (items: CatalogItem[], value: string) => items.filter((item) => !item.deleted_at || item.id === value);

export default function InfoSection({ form }: { form: ProductForm }) {
    const [creating, setCreating] = useState<'team' | 'brand' | null>(null);
    const { catalogs, setFields, teamNotice } = form;
    const { formData } = form.draft;

    const seasonInName = formData.name.match(SEASON_IN_NAME)?.[0].trim();
    const suggestedBrand = catalogs.brands.find((b) => b.id === form.suggestedBrandId && b.id !== formData.brand_id);
    const groupsColors = form.isShoe || Boolean(formData.model_group);
    const team = catalogs.teams.find((t) => t.id === formData.team_id);

    return (
        <FormSection title="Datos">
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                <Field
                    label="Nombre"
                    className="col-span-2"
                    hint={
                        seasonInName && (
                            <button
                                type="button"
                                className={`${TEXT_BUTTON} !text-amber-300`}
                                onClick={() =>
                                    setFields({
                                        name: formData.name.replace(seasonInName, '').replace(/\s{2,}/g, ' ').trim(),
                                        season: formData.season || seasonInName,
                                    })
                                }
                            >
                                Pasar «{seasonInName}» al campo Temporada
                            </button>
                        )
                    }
                >
                    {(id) => (
                        <input
                            id={id}
                            type="text"
                            maxLength={200}
                            value={formData.name}
                            onChange={(event) => setFields({ name: event.target.value })}
                            placeholder="Ej. 1ra equipación"
                            className={CONTROL}
                        />
                    )}
                </Field>

                <Field label="Equipo" className="col-span-2 sm:col-span-1">
                    {(id) => (
                        <PickerField
                            id={id}
                            title="Equipo"
                            items={available(catalogs.teams, formData.team_id).map((t) => ({ id: t.id, name: t.name, detail: t.country ?? undefined }))}
                            value={formData.team_id}
                            emptyLabel="Sin equipo"
                            onChange={(value) => form.selectTeam(catalogs.teams.find((t) => t.id === value) ?? null)}
                            create={{ label: 'Crear equipo', onClick: () => setCreating('team') }}
                        />
                    )}
                </Field>
                <Field
                    label="Marca"
                    className="col-span-2 sm:col-span-1"
                    hint={
                        suggestedBrand && (
                            <button type="button" className={TEXT_BUTTON} onClick={() => setFields({ brand_id: suggestedBrand.id })}>
                                Este equipo suele ir con {suggestedBrand.name} · Usarla
                            </button>
                        )
                    }
                >
                    {(id) => (
                        <PickerField
                            id={id}
                            title="Marca"
                            items={catalogs.brands}
                            value={formData.brand_id}
                            emptyLabel="Sin marca"
                            onChange={(brand_id) => setFields({ brand_id })}
                            create={{ label: 'Crear marca', onClick: () => setCreating('brand') }}
                        />
                    )}
                </Field>
                {teamNotice && (
                    <div role="status" className="col-span-2 flex flex-wrap items-center justify-between gap-x-4">
                        <p className={NOTICE}>Al cambiar a {team?.name ?? 'sin equipo'} se acomodaron la liga, los parches y los jugadores.</p>
                        <span className="flex gap-4">
                            <button type="button" onClick={teamNotice.undo} className={`${TEXT_BUTTON} !text-white`}>
                                Deshacer
                            </button>
                            <button type="button" onClick={teamNotice.dismiss} className={TEXT_BUTTON}>
                                Está bien
                            </button>
                        </span>
                    </div>
                )}

                <Field label="Categoría">
                    {(id) => (
                        <select id={id} value={formData.category_id} onChange={(event) => setFields({ category_id: event.target.value })} className={CONTROL}>
                            <option value="">Elegí una</option>
                            {catalogs.categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    )}
                </Field>
                <Field label="Público">
                    {(id) => (
                        <select id={id} value={formData.gender} onChange={(event) => setFields({ gender: event.target.value })} className={CONTROL}>
                            {PRODUCT_AUDIENCES.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    )}
                </Field>

                {(!form.isShoe || formData.season) && (
                    <Field label="Temporada" className="col-span-2 sm:col-span-1">
                        {(id) => (
                            <input
                                id={id}
                                type="text"
                                maxLength={200}
                                value={formData.season}
                                onChange={(event) => setFields({ season: event.target.value })}
                                placeholder="Opcional"
                                className={CONTROL}
                            />
                        )}
                    </Field>
                )}

                {groupsColors && (
                    <div className="col-span-2 min-w-0">
                        <ModelGroupField
                            value={formData.model_group}
                            suggestFrom={`${catalogs.brands.find((b) => b.id === formData.brand_id)?.name ?? ''} ${formData.name}`}
                            existing={catalogs.existingModelGroups}
                            onChange={(model_group) => setFields({ model_group })}
                        />
                    </div>
                )}
                <div className="col-span-2 min-w-0">
                    <ProductColorField colorName={formData.color_name} colorHex={formData.color_hex} existingColors={catalogs.existingColors} onSetFields={setFields} />
                </div>

                <Field label="Descripción" className="col-span-2">
                    {(id) => (
                        <textarea
                            id={id}
                            rows={4}
                            maxLength={5000}
                            value={formData.description}
                            onChange={(event) => setFields({ description: event.target.value })}
                            placeholder="Diseño, tela y detalles"
                            className={CONTROL}
                        />
                    )}
                </Field>
            </div>

            {creating && (
                <QuickCreateModal
                    type={creating}
                    leagues={available(catalogs.leagues, '')}
                    onClose={() => setCreating(null)}
                    onCreated={creating === 'brand' ? form.addBrand : form.addTeam}
                />
            )}
        </FormSection>
    );
}
