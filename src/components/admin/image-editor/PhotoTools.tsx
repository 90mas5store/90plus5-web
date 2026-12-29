import { Wand2 } from 'lucide-react';
import Field from '@/components/admin/ui/Field';
import Segmented from '@/components/admin/ui/Segmented';
import { ADD_BUTTON, HINT, LABEL, NOTICE } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import useToastMessage from '@/hooks/useToastMessage';
import { contractEdges, expandEdges } from '@/lib/image/cutoutEdges';
import { solidifySilhouetteOnImageData } from '@/lib/image/solidifySilhouette';
import { smoothCutout } from '@/lib/images/outline';
import { findGarment } from '@/lib/images/photoFrame';
import type { Tool } from './useBrush';
import type { CutoutCanvas } from './useCutoutCanvas';
import type { useBackgroundRemoval } from './useBackgroundRemoval';

const TOOLS: { value: Tool; label: string; hint: string }[] = [
    { value: 'restore', label: 'Devolver', hint: 'Pintá donde falta tela: vuelve tal como estaba en la foto original.' },
    { value: 'smart', label: 'Con IA', hint: 'Devuelve la tela y se salta el fondo. Sirve para los bordes.' },
    { value: 'erase', label: 'Borrar', hint: 'Pintá sobre lo que quedó del fondo.' },
    { value: 'move', label: 'Mover', hint: 'Con la foto acercada, arrastrala con el dedo para llegar a otra parte.' },
];
export const BRUSH = { min: 10, max: 140, initial: 36 };
const FILL_HOLES = { alphaThreshold: 18, closingRadius: 3 };

interface PhotoToolsProps {
    photo: CutoutCanvas;
    removal: ReturnType<typeof useBackgroundRemoval>;
    disabled: boolean;
    tool: Tool;
    onTool: (tool: Tool) => void;
    brushSize: number;
    onBrushSize: (size: number) => void;
    /** Sin esto, no se ofrece emparejar el tamaño. */
    uniform?: { value: boolean; onChange: (value: boolean) => void };
}

export default function PhotoTools({ photo, removal, disabled, tool, onTool, brushSize, onBrushSize, uniform }: PhotoToolsProps) {
    const toast = useToastMessage();
    /** Los arreglos de borde necesitan un recorte: con fondo no hay borde que arreglar. */
    const edges = (change: Parameters<CutoutCanvas['edit']>[0]) => {
        if (!photo.edit((cutout, original) => (findGarment(cutout) ? change(cutout, original) : null))) toast.info('Primero quitá el fondo');
    };
    const fixes = [
        { label: 'Suavizar', run: () => edges(({ data, width, height }) => smoothCutout(data, width, height)) },
        { label: 'Rellenar huecos', run: () => edges((cutout, original) => solidifySilhouetteOnImageData(original, cutout, FILL_HOLES)) },
        { label: 'Agrandar', run: () => edges(({ data, width, height }, original) => expandEdges(data, original.data, width, height)) },
        { label: 'Achicar', run: () => edges(({ data, width, height }) => contractEdges(data, width, height)) },
    ];

    return (
        <fieldset disabled={disabled} className="max-h-[38vh] shrink-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 lg:max-h-none lg:w-80 lg:border-l lg:border-white/[0.06]">
            {removal.error && (
                <p role="alert" className={NOTICE}>
                    {removal.error}
                </p>
            )}
            <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={removal.run} className={ADD_BUTTON}>
                    <Wand2 aria-hidden className="h-4 w-4" />
                    Quitar fondo
                </button>
                <button type="button" onClick={() => photo.edit((_, original) => original)} className={ADD_BUTTON}>
                    Dejar la original
                </button>
            </div>
            <div className="space-y-2">
                <p className={LABEL}>Pincel</p>
                <Segmented label="Pincel" options={TOOLS} value={tool} onChange={(next) => onTool(next)} />
                <p className={HINT}>
                    {!photo.hasOriginal && tool !== 'erase' && tool !== 'move' ? 'No está guardada la foto con fondo, así que no hay de dónde devolver tela. Subí la original de nuevo.' : TOOLS.find(({ value }) => value === tool)?.hint}
                </p>
            </div>
            {tool !== 'move' && (
                <Field label="Grosor">
                    {(id) => <input id={id} type="range" min={BRUSH.min} max={BRUSH.max} value={brushSize} onChange={(event) => onBrushSize(Number(event.target.value))} className="h-11 w-full cursor-pointer accent-white" />}
                </Field>
            )}
            <div className="space-y-2">
                <p className={LABEL}>Borde de la prenda</p>
                <div className="grid grid-cols-2 gap-2">
                    {fixes.map(({ label, run }) => (
                        <button key={label} type="button" onClick={run} className={ADD_BUTTON}>
                            {label}
                        </button>
                    ))}
                </div>
            </div>
            {uniform && <Switch label="Mismo tamaño que las demás" hint="Al guardar, centra la prenda. Una foto con fondo no cambia." checked={uniform.value} onChange={uniform.onChange} />}
        </fieldset>
    );
}
