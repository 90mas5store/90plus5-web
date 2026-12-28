'use client';

import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import SpecialBannerProductSelector from '@/components/admin/SpecialBannerProductSelector';
import { SECONDARY } from '@/components/admin/surfaces';
import { MAX_CLOSING_PRODUCTS, type AlertModel } from '@/lib/config/customerAlerts';

/** Qué modelos acompañan el aviso de cierre. Sin escoger, salen los más nuevos. */
export default function ClosingProductsField({ value, onChange }: { value: AlertModel[]; onChange: (models: AlertModel[]) => void }) {
    const [open, setOpen] = useState(false);
    const selected = useMemo(
        () => value.map(({ id, name, image_url, teams }) => ({ id, name, image_url: image_url ?? '', team_name: teams?.name })),
        [value]
    );

    return (
        <div>
            <p className="text-xs font-semibold text-neutral-300">Camisas del correo</p>
            <p className="mt-1 text-sm text-neutral-200 leading-relaxed">
                {value.length > 0
                    ? value.map(({ name, teams }) => [teams?.name, name].filter(Boolean).join(' ')).join(' · ')
                    : 'Automático: las más nuevas, una por equipo.'}
            </p>
            <div className="mt-1.5 flex items-center gap-4">
                <button type="button" onClick={() => setOpen(true)} className={SECONDARY}>
                    {value.length > 0 ? 'Cambiar camisas' : 'Escoger camisas'}
                </button>
                {value.length > 0 && (
                    <button type="button" onClick={() => onChange([])} className="min-h-9 text-xs font-semibold text-neutral-400 hover:text-white">
                        Volver a automático
                    </button>
                )}
            </div>
            {/* Fuera de la tarjeta: su desenfoque encerraría la ventana */}
            {open && createPortal(
                <SpecialBannerProductSelector
                    isOpen
                    onClose={() => setOpen(false)}
                    selectedProducts={selected}
                    title="Camisas del correo de cierre"
                    subtitle={`Escogé hasta ${MAX_CLOSING_PRODUCTS} para el correo de cierre`}
                    onChange={(products) => {
                        if (products.length > MAX_CLOSING_PRODUCTS) toast.error(`Solo caben ${MAX_CLOSING_PRODUCTS}: dejamos las primeras`);
                        onChange(
                            products.slice(0, MAX_CLOSING_PRODUCTS).map(({ id, name, image_url, team_name }) => ({
                                id, name, image_url, slug: '', teams: team_name ? { name: team_name } : null,
                            }))
                        );
                    }}
                />,
                document.body
            )}
        </div>
    );
}
