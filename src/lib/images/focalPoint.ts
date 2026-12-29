/** Encuadre de una foto que llena un marco (object-fit: cover), en porcentajes de object-position. */
export interface FocalPoint {
    x: number;
    y: number;
}

interface Size {
    width: number;
    height: number;
}

export const CENTERED: FocalPoint = { x: 50, y: 50 };

/** Menos de un píxel no es margen: es redondeo. */
const MIN_SLACK_PX = 1;

/** Acercamiento, en porcentaje. Menos de 100 dejaría franjas vacías: la foto ya no llenaría el marco. */
export const ZOOM = { min: 100, max: 300, step: 5 } as const;

export const zoomRatio = (percent?: number | null) => Math.min(ZOOM.max, Math.max(ZOOM.min, percent || ZOOM.min)) / 100;

/** Ancho que ocupa la foto en cada pantalla, para que el navegador baje una más grande si está acercada. */
export const zoomedSizes = (mobile: number, desktop: number) => `(min-width: 768px) ${desktop * 100}vw, ${mobile * 100}vw`;

const clampPercent = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export function parseFocalPoint(value?: string | null): FocalPoint {
    const match = value?.trim().match(/^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/);
    return match ? { x: clampPercent(Number(match[1])), y: clampPercent(Number(match[2])) } : CENTERED;
}

export const formatFocalPoint = ({ x, y }: FocalPoint) => `${x}% ${y}%`;

export const DEFAULT_FOCAL_POINT = formatFocalPoint(CENTERED);

/** Píxeles de la foto que quedan fuera del marco en cada sentido: lo que se puede mover. */
export function coverSlack(photo: Size, frame: Size, zoom = 1): FocalPoint {
    if (!photo.width || !photo.height) return { x: 0, y: 0 };
    const scale = Math.max(frame.width / photo.width, frame.height / photo.height) * zoom;
    const spare = (value: number) => (value < MIN_SLACK_PX ? 0 : value);
    return { x: spare(photo.width * scale - frame.width), y: spare(photo.height * scale - frame.height) };
}

/** La foto sigue al dedo: si se arrastra a la derecha, aparece lo que estaba tapado a la izquierda. */
export function dragFocalPoint(start: FocalPoint, moved: FocalPoint, slack: FocalPoint): FocalPoint {
    const along = (axis: 'x' | 'y') => (slack[axis] ? clampPercent(start[axis] - (moved[axis] / slack[axis]) * 100) : start[axis]);
    return { x: along('x'), y: along('y') };
}
