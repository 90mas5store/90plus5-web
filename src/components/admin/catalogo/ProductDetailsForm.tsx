'use client';

import { useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';
import { PRODUCT_DETAIL_FIELDS, productDetailsSchema, type ProductDetailsSettings } from '@/lib/config/productDetails';
import { CARD, INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON } from '@/components/admin/ui/styles';

/** Textos comunes que la ficha muestra según lo que tenga cada producto. */
export default function ProductDetailsForm({ initial }: { initial: ProductDetailsSettings }) {
    const toast = useToastMessage();
    const [details, setDetails] = useState(initial);
    const [saving, setSaving] = useState(false);
    const parsed = productDetailsSchema.safeParse(details);

    const handleSave = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!parsed.success) return;
        setSaving(true);
        try {
            const res = await fetch('/api/admin/catalog/texts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(parsed.data),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setDetails(data.details);
            toast.success('Textos de la ficha guardados');
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudieron guardar los textos');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSave} className={CARD}>
            <SectionHeader title="Detalles de todas las fichas" description="Cada producto muestra solo los que le corresponden. Dejá uno vacío para ocultarlo." />
            <div className="grid md:grid-cols-2 gap-5">
                {PRODUCT_DETAIL_FIELDS.map(({ id, label, when }) => (
                    <Field key={id} label={label} hint={when}>
                        {(field) => <textarea
                            id={field}
                            rows={2}
                            value={details[id]}
                            onChange={(e) => setDetails({ ...details, [id]: e.target.value })}
                            className={INPUT}
                        />}
                    </Field>
                ))}
            </div>
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                {!parsed.success && <p role="alert" className="text-xs text-rose-400">{parsed.error.issues[0]?.message}</p>}
                <button type="submit" disabled={saving || !parsed.success} className={ADD_BUTTON}>
                    {saving ? 'Guardando…' : 'Guardar detalles'}
                </button>
            </div>
        </form>
    );
}
