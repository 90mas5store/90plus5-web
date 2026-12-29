'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import IconButton from '@/components/admin/ui/IconButton';
import { ADD_BUTTON, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { CHECKERBOARD } from './checkerboard';
import type { useBackgroundRemoval } from './useBackgroundRemoval';
import type { CutoutCanvas } from './useCutoutCanvas';
import { useBrush, type Tool } from './useBrush';
import { useFitSize } from './useFitSize';

const ZOOM = { min: 1, max: 4, step: 0.5 };

/** Detrás de la prenda: cada fondo deja ver restos distintos. */
const BACKDROPS = [
    { name: 'Cuadros', style: CHECKERBOARD },
    { name: 'Oscuro', style: { backgroundColor: '#07080a' } },
    { name: 'Claro', style: { backgroundColor: '#f4f4f5' } },
];

interface PhotoStageProps {
    photo: CutoutCanvas;
    removal: ReturnType<typeof useBackgroundRemoval>;
    tool: Tool;
    brushSize: number;
}

/** La foto que se retoca, con su acercamiento y la original para comparar. */
export default function PhotoStage({ photo, removal, tool, brushSize }: PhotoStageProps) {
    const { canvasRef, originalRef } = photo;
    const area = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState(1);
    const [backdrop, setBackdrop] = useState(0);
    const [comparing, setComparing] = useState(false);
    const fit = useFitSize(area, photo.size);
    const busy = photo.state === 'loading' || removal.removing;
    const { cursor, handlers } = useBrush(photo, tool, brushSize, photo.state === 'ready' && !busy && !comparing);

    // Al acercar, lo que estaba en el centro se queda en el centro
    const lastZoom = useRef(zoom);
    useLayoutEffect(() => {
        const box = area.current;
        const ratio = zoom / lastZoom.current;
        lastZoom.current = zoom;
        if (!box || ratio === 1) return;
        box.scrollLeft = (box.scrollLeft + box.clientWidth / 2) * ratio - box.clientWidth / 2;
        box.scrollTop = (box.scrollTop + box.clientHeight / 2) * ratio - box.clientHeight / 2;
    }, [zoom]);

    const change = (step: number) => setZoom((current) => Math.max(ZOOM.min, Math.min(ZOOM.max, current + step)));

    return (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1" style={BACKDROPS[backdrop].style}>
                <div ref={area} className="absolute inset-0 flex select-none overflow-auto p-4">
                    <div className="relative m-auto shrink-0" style={{ width: fit.width * zoom, height: fit.height * zoom }}>
                        <canvas ref={canvasRef} {...handlers} className={`block h-full w-full ${tool === 'move' ? 'cursor-grab' : 'touch-none cursor-crosshair'}`} />
                        <canvas ref={originalRef} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${comparing ? '' : 'invisible'}`} />
                    </div>
                </div>
                {busy && (
                    <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#07080a]/85 p-6 text-center">
                        <Loader2 aria-hidden className="h-8 w-8 animate-spin text-white" />
                        <p className="text-sm font-bold text-white">{removal.removing ? 'Quitando el fondo' : 'Abriendo la foto'}</p>
                        {removal.removing && (
                            <>
                                <p className="text-xs text-neutral-400">Toma unos segundos; con fondos difíciles, hasta un minuto.</p>
                                <button type="button" onClick={removal.cancel} className={ADD_BUTTON}>
                                    Cancelar
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-2 border-y border-white/[0.06] px-4">
                <button type="button" aria-pressed={comparing} disabled={busy} onClick={() => setComparing(!comparing)} className={`${TEXT_BUTTON} ${comparing ? '!text-white' : ''}`}>
                    {comparing ? 'Volver al recorte' : 'Ver original'}
                </button>
                <button type="button" onClick={() => setBackdrop((current) => (current + 1) % BACKDROPS.length)} className={TEXT_BUTTON}>
                    Fondo · {BACKDROPS[backdrop].name}
                </button>
                <div className="flex items-center">
                    <IconButton icon={ZoomOut} label="Alejar" disabled={zoom <= ZOOM.min} onClick={() => change(-ZOOM.step)} />
                    <IconButton icon={ZoomIn} label="Acercar" disabled={zoom >= ZOOM.max} onClick={() => change(ZOOM.step)} />
                </div>
            </div>
            {cursor && (
                <span
                    aria-hidden
                    className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-white/20 shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
                    style={{ left: cursor.x, top: cursor.y, width: brushSize, height: brushSize }}
                />
            )}
        </div>
    );
}
