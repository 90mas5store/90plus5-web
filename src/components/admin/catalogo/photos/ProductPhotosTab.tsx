'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import ImageTouchUpModal from '@/components/admin/image-editor/ImageTouchUpModal';
import { CARD, PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import PhotoReviewItem from './PhotoReviewItem';
import { stageOf, usePhotoBatch, type PhotoStage } from './usePhotoBatch';

const PAGE = 12;

const STAGES: { id: PhotoStage; label: string; empty: string }[] = [
    { id: 'pending', label: 'Sin preparar', empty: 'No queda ninguna foto sin preparar.' },
    { id: 'review', label: 'Por aprobar', empty: 'Aquí aparecen las fotos listas para comparar y aprobar.' },
    { id: 'manual', label: 'A mano', empty: 'Aquí quedan las fotos que no se pueden recortar solas.' },
    { id: 'done', label: 'Listas', empty: 'Todavía no aprobaste ninguna foto.' },
];

/** Quita el fondo e iguala el tamaño de las fotos existentes, con aprobación una por una. */
export default function ProductPhotosTab() {
    const batch = usePhotoBatch();
    const { products, work, progress } = batch;
    const [stage, setStage] = useState<PhotoStage>('pending');
    const [visible, setVisible] = useState(PAGE);
    const [editingId, setEditingId] = useState<string | null>(null);

    if (batch.loadError) {
        return (
            <p className="py-10 text-center text-sm text-neutral-400">
                No se pudieron cargar las fotos. Recargá la página para intentarlo de nuevo.
            </p>
        );
    }
    if (!products) return <Loader2 className="w-6 h-6 mx-auto my-10 animate-spin text-neutral-400" aria-label="Cargando" />;

    const inStage = (id: PhotoStage) => products.filter((p) => stageOf(p, work[p.id]) === id);
    const shown = inStage(stage);
    const pending = inStage('pending').length;
    const editing = products.find((p) => p.id === editingId);
    const editingWork = editing && work[editing.id];
    const editingPhoto = editingWork?.status === 'ready' ? editingWork : null;

    const show = (next: PhotoStage) => {
        setStage(next);
        setVisible(PAGE);
    };

    return (
        <section className={CARD}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06] mb-4">
                <div>
                    <h2 className="text-base font-extrabold text-white">Fotos sin fondo y del mismo tamaño</h2>
                    <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                        Prepara gratis la foto principal de cada producto. La tienda solo cambia cuando aprobás, y podés
                        volver a la anterior. Lo que no apruebes se pierde al salir de esta pestaña.
                    </p>
                </div>
                {progress ? (
                    <button type="button" onClick={batch.stop} className={`${SECONDARY} shrink-0`}>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Detener · {progress.done} de {progress.total}
                    </button>
                ) : (
                    pending > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                show('review');
                                void batch.prepare();
                            }}
                            className={`${PRIMARY} shrink-0`}
                        >
                            Preparar {pending} {pending === 1 ? 'foto' : 'fotos'}
                        </button>
                    )
                )}
            </div>

            <div className="inline-flex max-w-full items-center gap-1 bg-white/[0.04] p-1 rounded-xl sm:rounded-2xl border border-white/[0.06] overflow-x-auto scrollbar-none">
                {STAGES.map(({ id, label }) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={stage === id}
                        onClick={() => show(id)}
                        className={`whitespace-nowrap text-xs px-3 py-1.5 rounded-lg sm:rounded-xl transition-all ${
                            stage === id
                                ? 'bg-white text-black font-extrabold active:scale-[0.98]'
                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                        }`}
                    >
                        {label} · {inStage(id).length}
                    </button>
                ))}
            </div>

            {shown.length === 0 ? (
                <p className="py-10 text-center text-sm text-neutral-400">
                    {stage === 'review' && progress ? 'Preparando las primeras fotos…' : STAGES.find(({ id }) => id === stage)!.empty}
                </p>
            ) : (
                <ul className="mt-5 grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                    {shown.slice(0, visible).map((product) => (
                        <PhotoReviewItem
                            key={product.id}
                            product={product}
                            work={work[product.id]}
                            busy={batch.busyIds.has(product.id)}
                            onApprove={() => void batch.approve(product)}
                            onRetouch={() => setEditingId(product.id)}
                            onDiscard={() => batch.discard(product.id)}
                            onUndo={() => void batch.undo(product)}
                        />
                    ))}
                </ul>
            )}
            {shown.length > visible && (
                <button type="button" onClick={() => setVisible((count) => count + PAGE)} className={`${SECONDARY} mt-6 w-full`}>
                    Ver más · quedan {shown.length - visible}
                </button>
            )}

            {editing && (
                <ImageTouchUpModal
                    key={editing.id}
                    isOpen
                    originalSrc={editing.image}
                    currentCutoutSrc={editingPhoto?.preview ?? editing.image}
                    originalPlacement={editingPhoto?.originalPlacement}
                    allowUniformSize
                    onSave={(blob, originalPlacement) => batch.retouch(editing.id, { blob, originalPlacement })}
                    onClose={() => setEditingId(null)}
                />
            )}
        </section>
    );
}
