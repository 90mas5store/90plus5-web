'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import ImageTouchUpModal from '@/components/admin/image-editor/ImageTouchUpModal';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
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
            <section className={CARD}>
                <ListEmpty title="No se pudieron cargar las fotos">Recargá la página para intentarlo de nuevo.</ListEmpty>
            </section>
        );
    }
    if (!products) return <section className={CARD}><ListLoading label="Cargando fotos" /></section>;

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
            <SectionHeader
                title="Fotos sin fondo y del mismo tamaño"
                description="Prepara gratis la foto principal de cada producto. La tienda solo cambia cuando aprobás, y podés volver a la anterior. Lo que no apruebes se pierde al salir de esta pestaña."
            >
                {progress ? (
                    <button type="button" onClick={batch.stop} className={ADD_BUTTON}>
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
                            className={`${PRIMARY} min-h-11`}
                        >
                            Preparar {pending} {pending === 1 ? 'foto' : 'fotos'}
                        </button>
                    )
                )}
            </SectionHeader>

            <Segmented
                wrap
                label="Etapa de las fotos"
                options={STAGES.map(({ id, label }) => ({ value: id, label: `${label} · ${inStage(id).length}` }))}
                value={stage}
                onChange={show}
            />

            {shown.length === 0 ? (
                <ListEmpty title={stage === 'review' && progress ? 'Preparando las primeras fotos…' : STAGES.find(({ id }) => id === stage)!.empty} />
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
                <button type="button" onClick={() => setVisible((count) => count + PAGE)} className={`${ADD_BUTTON} mt-6 w-full`}>
                    Ver más · quedan {shown.length - visible}
                </button>
            )}

            {editing && (
                <ImageTouchUpModal
                    key={editing.id}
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
