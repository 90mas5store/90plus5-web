'use client';

import { useEffect, useRef, useState } from 'react';
import { Redo2, Undo2, X } from 'lucide-react';
import { PRIMARY } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import { LoadFailed } from '@/components/admin/ui/ListState';
import Portal from '@/components/ui/Portal';
import { useModalDialog } from '@/hooks/useModalDialog';
import useToastMessage from '@/hooks/useToastMessage';
import { framePhoto } from '@/lib/image/framePhoto';
import type { Rect } from '@/lib/images/photoFrame';
import PhotoStage from './PhotoStage';
import PhotoTools, { BRUSH } from './PhotoTools';
import { useBackgroundRemoval } from './useBackgroundRemoval';
import type { Tool } from './useBrush';
import { useCutoutCanvas } from './useCutoutCanvas';

export interface ImageTouchUpModalProps {
    originalSrc: string;
    currentCutoutSrc: string;
    /** Lugar de la foto original dentro del recorte actual, si ya se había emparejado su tamaño. */
    originalPlacement?: Rect | null;
    onSave: (editedBlob: Blob, originalPlacement: Rect) => void | Promise<void>;
    onClose: () => void;
    /** Quita el fondo apenas abre. */
    autoRunRemoval?: boolean;
    /** Ofrece dejar la prenda del mismo tamaño que las demás fotos de producto. */
    allowUniformSize?: boolean;
}

const toPng = (canvas: HTMLCanvasElement) =>
    new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se generó la foto'))), 'image/png'));

function PhotoEditor({ originalSrc, currentCutoutSrc, originalPlacement = null, onSave, onClose, autoRunRemoval = false, allowUniformSize = false }: ImageTouchUpModalProps) {
    const toast = useToastMessage();
    const photo = useCutoutCanvas({ cutoutSrc: currentCutoutSrc, originalSrc, originalPlacement });
    const removal = useBackgroundRemoval(photo, originalSrc || currentCutoutSrc, autoRunRemoval);
    const [chosenTool, setTool] = useState<Tool | null>(null);
    // Sin la foto con fondo no hay tela que devolver
    const tool = chosenTool ?? (photo.hasOriginal ? 'restore' : 'erase');
    const [brushSize, setBrushSize] = useState(BRUSH.initial);
    const [uniform, setUniform] = useState(allowUniformSize);
    const [saving, setSaving] = useState(false);
    const working = saving || removal.removing;
    const ready = photo.state === 'ready' && !working;
    const { undo, redo, canUndo, canRedo } = photo.history;

    // Con cambios o a medio guardar, cerrar sin querer perdería el retoque
    const close = () => {
        if (!working) onClose();
    };
    const dialog = useModalDialog<HTMLDivElement>(true, close);

    const shortcuts = useRef({ undo, redo, ready });
    useEffect(() => {
        shortcuts.current = { undo, redo, ready };
    });
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const key = event.key.toLowerCase();
            if (!(event.metaKey || event.ctrlKey) || !shortcuts.current.ready || (key !== 'z' && key !== 'y')) return;
            event.preventDefault();
            if (key === 'y' || event.shiftKey) shortcuts.current.redo();
            else shortcuts.current.undo();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const save = async () => {
        const canvas = photo.canvasRef.current;
        if (!canvas || !ready) return;
        setSaving(true);
        try {
            const framed = uniform ? framePhoto(canvas, photo.placement.current) : null;
            await onSave(await toPng(framed?.canvas ?? canvas), framed?.originalPlacement ?? photo.placement.current);
            onClose();
        } catch (error) {
            console.error('[retoque] No se guardó', error);
            toast.error('No se pudo guardar la foto. Probá de nuevo.');
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 lg:p-5">
            <div ref={dialog} role="dialog" aria-modal="true" aria-label="Retocar foto" tabIndex={-1} className="flex h-full w-full max-w-7xl flex-col bg-[#0a0c10] outline-none lg:rounded-3xl lg:border lg:border-white/[0.08]">
                <header className="flex shrink-0 items-center gap-1 border-b border-white/[0.06] py-1.5 pl-4 pr-2 pt-[max(0.375rem,env(safe-area-inset-top))]">
                    <h2 className="min-w-0 flex-1 truncate text-base font-black text-white">Retocar foto</h2>
                    <IconButton icon={Undo2} label="Deshacer" disabled={!ready || !canUndo} onClick={undo} />
                    <IconButton icon={Redo2} label="Rehacer" disabled={!ready || !canRedo} onClick={redo} />
                    <IconButton icon={X} label="Cerrar" disabled={working} onClick={close} />
                </header>
                {photo.state === 'failed' ? (
                    <div className="flex flex-1 items-center justify-center p-5">
                        <LoadFailed onRetry={photo.reload} />
                    </div>
                ) : (
                    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                        <PhotoStage photo={photo} removal={removal} tool={tool} brushSize={brushSize} />
                        <PhotoTools
                            photo={photo}
                            removal={removal}
                            disabled={!ready}
                            tool={tool}
                            onTool={setTool}
                            brushSize={brushSize}
                            onBrushSize={setBrushSize}
                            uniform={allowUniformSize ? { value: uniform, onChange: setUniform } : undefined}
                        />
                    </div>
                )}
                <footer className="shrink-0 border-t border-white/[0.06] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:flex lg:justify-end">
                    <button type="button" onClick={() => void save()} disabled={!ready} aria-busy={saving} className={`${PRIMARY} min-h-11 w-full lg:w-72`}>
                        {saving ? 'Guardando…' : 'Guardar foto'}
                    </button>
                </footer>
            </div>
        </div>
    );
}

/** Quitar el fondo de una foto y retocarla con pincel. Se muestra mientras está montada. */
export default function ImageTouchUpModal(props: ImageTouchUpModalProps) {
    return (
        <Portal>
            <PhotoEditor {...props} />
        </Portal>
    );
}
