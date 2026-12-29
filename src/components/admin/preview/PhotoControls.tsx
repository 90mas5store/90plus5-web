import { ZOOM, type FocalPoint } from '@/lib/images/focalPoint';

interface RangeProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    /** Por qué no se puede mover; vacío si se puede. */
    blockedReason?: string;
    onChange: (value: number) => void;
}

function Range({ label, value, min, max, step = 1, blockedReason, onChange }: RangeProps) {
    return (
        <label className="block text-xs font-semibold text-neutral-300">
            <span className="flex justify-between gap-3">
                {label}
                <span className="font-normal text-neutral-400">{blockedReason ?? `${value}%`}</span>
            </span>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={Boolean(blockedReason)}
                onChange={(event) => onChange(Number(event.target.value))}
                className="mt-1 h-8 w-full accent-primary disabled:opacity-40"
            />
        </label>
    );
}

interface PhotoControlsProps {
    point: FocalPoint;
    onPoint: (point: FocalPoint) => void;
    /** Acercamiento en porcentaje. */
    zoom: number;
    onZoom: (zoom: number) => void;
    /** En qué sentidos sobra foto; donde no sobra, moverla no cambia nada. */
    canMove: { x: boolean; y: boolean };
}

const FITS = 'Ya entra completa';

/** Acercar y mover la foto con controles: también con el teclado, o para el último ajuste fino. */
export default function PhotoControls({ point, onPoint, zoom, onZoom, canMove }: PhotoControlsProps) {
    return (
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
            <Range label="Alejar o acercar" value={zoom} {...ZOOM} onChange={onZoom} />
            <Range label="Izquierda a derecha" value={point.x} min={0} max={100} blockedReason={canMove.x ? undefined : FITS} onChange={(x) => onPoint({ ...point, x })} />
            <Range label="Arriba a abajo" value={point.y} min={0} max={100} blockedReason={canMove.y ? undefined : FITS} onChange={(y) => onPoint({ ...point, y })} />
        </div>
    );
}
