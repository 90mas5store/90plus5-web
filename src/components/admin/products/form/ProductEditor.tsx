'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import { ADMIN_ROUTES, editProductPath } from '@/lib/config/routes';
import { placeInQueue } from '@/lib/products/editor/productQueue';
import { useProductForm } from '../useProductForm';
import EditorHeader from './EditorHeader';
import InfoSection from './InfoSection';
import LeaguesPatchesSection from './LeaguesPatchesSection';
import PhotosSection from './PhotosSection';
import PlacementSection from './PlacementSection';
import PlayersSection from './PlayersSection';
import PriceSection from './PriceSection';
import SaveBar from '@/components/admin/ui/SaveBar';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';

interface ProductEditorProps {
    /** Sin id se crea un producto nuevo. */
    productId?: string;
    cloneFrom?: string;
}

/** Pantalla de producto: la misma para editar y para crear, en el celular y en la computadora. */
export default function ProductEditor({ productId, cloneFrom }: ProductEditorProps) {
    const form = useProductForm({ productId, cloneFrom });
    const [confirming, setConfirming] = useState<'delete' | 'discard' | null>(null);
    // Solo se dibuja cuando el producto ya cargó, así que nunca difiere de lo que manda el servidor
    const place = useMemo(() => (productId ? placeInQueue(productId) : null), [productId]);

    if (form.status === 'loading') {
        return (
            <div role="status" aria-label="Cargando el producto" className="flex h-[60dvh] items-center justify-center">
                <Loader2 aria-hidden className="h-8 w-8 animate-spin text-neutral-400" />
            </div>
        );
    }

    if (form.status === 'error') {
        return (
            <div className={`${CARD} mx-auto max-w-lg text-center`}>
                <h1 className="text-lg font-black text-white">No se pudo cargar el producto</h1>
                <p className="mt-1 mb-4 text-sm text-neutral-400">Revisá tu conexión. No se cambió nada en la tienda.</p>
                <button type="button" onClick={form.retry} className={`${PRIMARY} min-h-11`}>
                    Reintentar
                </button>
                <Link href={ADMIN_ROUTES.products} className={`${TEXT_BUTTON} mt-1 w-full justify-center`}>
                    Volver a productos
                </Link>
            </div>
        );
    }

    // En tenis no aplican, salvo que el producto ya las tenga puestas
    const { selectedLeagues, productPatches, formData } = form.draft;
    const showLeagues = !form.isShoe || selectedLeagues.size + productPatches.size > 0;
    const showPlayers = !form.isShoe || formData.allows_customization;
    const next = place?.next;

    return (
        <div className={`mx-auto max-w-6xl space-y-4 pb-10 md:space-y-6 md:pb-24 ${form.saving ? 'pointer-events-none opacity-60' : ''}`}>
            <EditorHeader form={form} place={place} onDelete={() => setConfirming('delete')} />

            <div className="grid min-w-0 gap-4 md:gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
                <div className="min-w-0">
                    <PhotosSection form={form} />
                </div>
                <div className="min-w-0 space-y-4 md:space-y-6 lg:row-span-2">
                    <PriceSection form={form} />
                    <InfoSection form={form} />
                </div>
                <div className="min-w-0 space-y-4 md:space-y-6">
                    {showPlayers && <PlayersSection form={form} />}
                    {showLeagues && <LeaguesPatchesSection form={form} />}
                    <PlacementSection form={form} />
                </div>
            </div>

            {form.dirty && (
                <SaveBar
                    saving={form.saving}
                    saveLabel={productId ? 'Guardar' : 'Crear producto'}
                    onSave={() => void form.save()}
                    onSaveAndNext={next ? () => void form.saveAndGo(editProductPath(next)) : undefined}
                    onDiscard={() => setConfirming('discard')}
                />
            )}

            <ConfirmDialog
                open={confirming === 'discard'}
                title="¿Descartar los cambios?"
                message={productId ? 'El producto vuelve a quedar como está en la tienda.' : 'Se pierde lo que llenaste y el producto no se crea.'}
                confirmLabel="Descartar"
                onConfirm={form.discard}
                onCancel={() => setConfirming(null)}
            />
            <ConfirmDialog
                open={confirming === 'delete'}
                title="¿Eliminar este producto?"
                message="Si ya tiene pedidos se mueve a la papelera; si no, se borra para siempre."
                confirmLabel="Eliminar"
                onConfirm={() => void form.remove()}
                onCancel={() => setConfirming(null)}
            />
            <ConfirmDialog
                open={form.guard.asking}
                title="Tenés cambios sin guardar"
                message="Si salís ahora se pierden."
                confirmLabel="Salir sin guardar"
                onConfirm={form.guard.discardAndLeave}
                onCancel={form.guard.stay}
            />
        </div>
    );
}
