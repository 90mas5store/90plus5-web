'use client';

import { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import useToastMessage from '@/hooks/useToastMessage';
import { PRODUCT_DETAIL_FIELDS, productDetailsSchema, type ProductDetailsSettings } from '@/lib/config/productDetails';
import { CARD, INPUT, SECONDARY } from '@/components/admin/surfaces';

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
            <div className="pb-3.5 border-b border-white/[0.06] mb-4">
                <h2 className="text-base font-extrabold text-white">Detalles que aparecen en todas las fichas</h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                    Cada producto muestra solo los que le corresponden. Dejá uno vacío para ocultarlo.
                </p>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
                {PRODUCT_DETAIL_FIELDS.map(({ id, label, when }) => (
                    <div key={id}>
                        <label htmlFor={`detail-${id}`} className="block text-xs font-bold text-white mb-1.5">
                            {label} <span className="font-normal text-neutral-400">· {when}</span>
                        </label>
                        <textarea
                            id={`detail-${id}`}
                            rows={2}
                            value={details[id]}
                            onChange={(e) => setDetails({ ...details, [id]: e.target.value })}
                            className={INPUT}
                        />
                    </div>
                ))}
            </div>
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                {!parsed.success && <p role="alert" className="text-xs text-rose-400">{parsed.error.issues[0]?.message}</p>}
                <button type="submit" disabled={saving || !parsed.success} className={SECONDARY}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Guardar detalles
                </button>
            </div>
        </form>
    );
}
