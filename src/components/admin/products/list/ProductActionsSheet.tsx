'use client';

import { useState } from 'react';
import { Copy, Link2, Pencil, Trash2, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import ShareLinkSheet from '@/components/admin/share/ShareLinkSheet';
import QuickPicks from '@/components/admin/ui/QuickPicks';
import Sheet from '@/components/admin/ui/Sheet';
import { HINT } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import { productTarget } from '@/lib/admin/shareTarget';
import { editProductPath } from '@/lib/config/routes';
import { DURATIONS_HOURS, isLive, type CatalogProduct } from '@/lib/products/editor/catalogList';
import { productOwner } from './productDetails';
import type { useProductActions } from './useProductActions';

interface ProductActionsSheetProps {
    product: CatalogProduct;
    actions: ReturnType<typeof useProductActions>;
    /** Mandar a la papelera: solo quien administra todo. */
    canTrash: boolean;
    onClose: () => void;
}

const ACTION = 'flex min-h-12 w-full cursor-pointer items-center gap-3 text-left text-sm font-semibold text-neutral-200 transition-colors hover:text-white disabled:opacity-40';

const Action = ({ icon: Icon, label }: { icon: LucideIcon; label: string }) => (
    <>
        <Icon aria-hidden className="h-4 w-4 text-neutral-400" />
        {label}
    </>
);

const time = (date: string) => new Date(date).toLocaleTimeString('es-HN', { hour: 'numeric', minute: '2-digit' });

export default function ProductActionsSheet({ product, actions, canTrash, onClose }: ProductActionsSheetProps) {
    const [trashing, setTrashing] = useState(false);
    const [sharing, setSharing] = useState(false);
    const { id, name, slug, active, trendingUntil } = product;
    const live = isLive(product);

    if (trashing) {
        return (
            <ConfirmDialog
                open
                title="¿Mandar a la papelera?"
                message={`«${name}» deja de verse en la tienda. Podés recuperarlo desde Configuración, en Papelera.`}
                confirmLabel="Mandar a la papelera"
                onConfirm={() => void actions.trash(id)}
                onCancel={onClose}
            />
        );
    }
    if (sharing && slug) return <ShareLinkSheet product={productTarget({ ...product, slug, owner: productOwner(product) })} onClose={onClose} />;
    return (
        <Sheet title={name} onClose={onClose}>
            <div className="divide-y divide-white/[0.06] overflow-y-auto px-5" aria-busy={actions.busy}>
                <Link href={editProductPath(id)} className={ACTION}>
                    <Action icon={Pencil} label="Editar" />
                </Link>
                {/* Oculta no abre en la tienda: no hay nada que compartir */}
                {active && slug && (
                    <button type="button" onClick={() => setSharing(true)} className={ACTION}>
                        <Action icon={Link2} label="Compartir enlace" />
                    </button>
                )}
                <Switch label="Se ve en la tienda" checked={active} onChange={(visible) => void actions.setVisible(id, visible)} />
                <div className="space-y-2 py-3">
                    <p className="text-sm font-semibold text-neutral-200">{live ? `En vivo hasta las ${time(trendingUntil)}` : 'Marcar «En vivo»'}</p>
                    <p className={HINT}>Para cuando su equipo está jugando. Se quita solo.</p>
                    <QuickPicks
                        label="Cuánto tiempo"
                        items={[
                            ...DURATIONS_HOURS.map((hours) => ({ label: `${hours} horas`, onPick: () => void actions.setLive(id, hours) })),
                            ...(live ? [{ label: 'Quitar', onPick: () => void actions.setLive(id, null) }] : []),
                        ]}
                    />
                </div>
                <button
                    type="button"
                    disabled={actions.busy}
                    onClick={() => {
                        void actions.duplicate(id);
                        onClose();
                    }}
                    className={ACTION}
                >
                    <Action icon={Copy} label="Hacer una copia" />
                </button>
                {canTrash && (
                    <button type="button" disabled={actions.busy} onClick={() => setTrashing(true)} className={ACTION}>
                        <Action icon={Trash2} label="Mandar a la papelera" />
                    </button>
                )}
            </div>
        </Sheet>
    );
}
