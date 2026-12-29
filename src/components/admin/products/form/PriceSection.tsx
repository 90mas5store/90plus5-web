'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import Disclosure from '@/components/ui/Disclosure';
import type { AdminVariant } from '@/types/adminProduct';
import { formatVersionLabel, PRODUCT_VERSIONS } from '@/lib/products/versionLabel';
import QuickCreateSizeModal from '../QuickCreateSizeModal';
import type { ProductForm } from '../useProductForm';
import FormSection from '@/components/admin/ui/FormSection';
import VersionCard from './VersionCard';
import { ADD_BUTTON, NOTICE, TEXT_BUTTON } from '@/components/admin/ui/styles';

export default function PriceSection({ form }: { form: ProductForm }) {
    const [creatingSize, setCreatingSize] = useState(false);
    const { catalogs, draft, saved, sizeOptions } = form;

    // Una versión se queda donde estaba al abrir: si se movió al ocultarla, deshacerlo obligaba a buscarla
    const wasHidden = new Set(saved.variants.filter((v) => !v.active).map((v) => v.tempId));
    const hidden = draft.variants.filter((v) => wasHidden.has(v.tempId) && !v.active);
    const shown = draft.variants.filter((v) => !hidden.includes(v));
    const onSale = draft.variants.filter((v) => v.active);
    const missing = PRODUCT_VERSIONS.filter((version) => !onSale.some((v) => v.version === version));

    const card = (variant: AdminVariant) => (
        <VersionCard
            key={variant.tempId}
            variant={variant}
            sizeOptions={sizeOptions}
            allSizes={catalogs.allSizes}
            onChange={(patch) => form.updateVariant(variant.tempId, patch)}
            onRemove={() => form.removeVariant(variant.tempId)}
            onCopySizes={variant.active && onSale.length > 1 ? () => form.copySizes(variant) : undefined}
        />
    );

    return (
        <FormSection title="Precio y tallas">
            <div className="divide-y divide-white/[0.06]">{shown.map(card)}</div>
            {onSale.length === 0 && <p className={NOTICE}>No hay ninguna versión a la venta: en la tienda no se va a poder comprar.</p>}

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4">
                {missing.map((version) => (
                    <button key={version} type="button" onClick={() => form.addVersion(version)} className={ADD_BUTTON}>
                        <Plus aria-hidden className="h-4 w-4" />
                        {formatVersionLabel(version)}
                    </button>
                ))}
                <button type="button" onClick={() => setCreatingSize(true)} className={TEXT_BUTTON}>
                    Crear una talla
                </button>
            </div>

            {hidden.length > 0 && (
                <div className="mt-3 border-t border-white/[0.06] pt-2">
                    <Disclosure summary={<span className="text-sm text-neutral-400">Versiones ocultas · {hidden.length}</span>}>
                        <div className="divide-y divide-white/[0.06] pt-3">{hidden.map(card)}</div>
                    </Disclosure>
                </div>
            )}

            {creatingSize && (
                <QuickCreateSizeModal
                    categories={catalogs.categories}
                    defaultGender={draft.formData.gender}
                    isShoe={form.isShoe}
                    onClose={() => setCreatingSize(false)}
                    onCreated={form.addSize}
                />
            )}
        </FormSection>
    );
}
