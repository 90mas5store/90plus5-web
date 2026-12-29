'use client';

import { useMemo, useState } from 'react';
import { SECONDARY } from '@/components/admin/surfaces';
import ProductPickerSheet from '@/components/admin/ui/ProductPickerSheet';
import { LABEL, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { MAX_CLOSING_PRODUCTS, type AlertModel } from '@/lib/config/customerAlerts';

/** Qué modelos acompañan el aviso de cierre. Sin escoger, salen los más nuevos. */
export default function ClosingProductsField({ value, onChange }: { value: AlertModel[]; onChange: (models: AlertModel[]) => void }) {
    const [isOpen, setIsOpen] = useState(false);
    const selected = useMemo(
        () => value.map(({ id, name, image_url, teams }) => ({ id, name, image_url: image_url ?? '', team_name: teams?.name })),
        [value]
    );

    return (
        <div>
            <p className={LABEL}>Camisas del correo</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-200">
                {value.length > 0
                    ? value.map(({ name, teams }) => [teams?.name, name].filter(Boolean).join(' ')).join(' · ')
                    : 'Automático: las más nuevas, una por equipo.'}
            </p>
            <div className="mt-1.5 flex items-center gap-4">
                <button type="button" onClick={() => setIsOpen(true)} className={`${SECONDARY} min-h-11`}>
                    {value.length > 0 ? 'Cambiar camisas' : 'Escoger camisas'}
                </button>
                {value.length > 0 && (
                    <button type="button" onClick={() => onChange([])} className={TEXT_BUTTON}>
                        Volver a automático
                    </button>
                )}
            </div>
            {isOpen && (
                <ProductPickerSheet
                    title={`Hasta ${MAX_CLOSING_PRODUCTS} camisas para el correo`}
                    selected={selected}
                    max={MAX_CLOSING_PRODUCTS}
                    onClose={() => setIsOpen(false)}
                    onChange={(products) =>
                        onChange(
                            products.map(({ id, name, image_url, team_name }) => ({
                                id, name, image_url, slug: '', teams: team_name ? { name: team_name } : null,
                            }))
                        )
                    }
                />
            )}
        </div>
    );
}
