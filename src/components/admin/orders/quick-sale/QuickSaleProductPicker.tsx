'use client';

import { useState } from 'react';
import type { QuickSaleCatalogProduct } from '@/app/admin/quick-sale-actions';
import QuickPicks from '@/components/admin/ui/QuickPicks';
import { ADD_BUTTON, HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { formatLempiras } from '@/lib/accounting/report';
import { catalogName } from './catalogName';
import type { QuickSaleDraftItem } from './types';

interface QuickSaleProductPickerProps {
    product: QuickSaleCatalogProduct;
    onAdd: (item: Omit<QuickSaleDraftItem, 'uid' | 'quantity'>) => void;
    onBack: () => void;
}

/** Versión y talla. El precio, el costo y la cantidad se ajustan después, en la lista. */
export default function QuickSaleProductPicker({ product, onAdd, onBack }: QuickSaleProductPickerProps) {
    const [variantId, setVariantId] = useState(product.variants[0]?.id ?? '');
    const [sizeId, setSizeId] = useState('');
    const variant = product.variants.find(({ id }) => id === variantId);
    const size = variant?.sizes.find(({ id }) => id === sizeId);
    const needsSize = Boolean(variant?.sizes.length) && !size;

    const add = () => {
        const specs = [variant?.version, size && `Talla ${size.label}`].filter(Boolean).join(' · ');
        onAdd({
            productId: product.id,
            variantId: variant?.id ?? null,
            sizeId: size?.id ?? null,
            label: specs ? `${catalogName(product)} (${specs})` : catalogName(product),
            unitPrice: (variant?.price ?? 0) + (size?.additionalCost ?? 0),
            unitCost: variant?.cost ?? null,
        });
    };

    return (
        <div className="space-y-3 border-b border-white/[0.06] pb-4">
            <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 break-words text-sm font-bold leading-snug text-white">{catalogName(product)}</p>
                <button type="button" onClick={onBack} className={TEXT_BUTTON}>
                    Buscar otra
                </button>
            </div>
            {product.variants.length > 0 ? (
                <QuickPicks
                    label="Versión"
                    items={product.variants.map(({ id, version, price }) => ({
                        label: `${version} · ${formatLempiras(price)}`,
                        active: id === variantId,
                        onPick: () => {
                            setVariantId(id);
                            setSizeId('');
                        },
                    }))}
                />
            ) : (
                <p className={HINT}>No tiene versiones: el precio se escribe después de agregarla.</p>
            )}
            {variant && variant.sizes.length > 0 && (
                <QuickPicks label="Talla" items={variant.sizes.map(({ id, label }) => ({ label, active: id === sizeId, onPick: () => setSizeId(id) }))} />
            )}
            <button type="button" onClick={add} disabled={needsSize} className={`${ADD_BUTTON} w-full`}>
                {needsSize ? 'Elegí la talla' : 'Agregar a la venta'}
            </button>
        </div>
    );
}
