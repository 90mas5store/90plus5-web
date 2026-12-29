import type { BackgroundSample } from './backgroundSample';
import { smartRestore, type Point } from './smartRestore';

export type Brush = 'restore' | 'erase' | 'smart';

interface BrushStroke {
    brush: Brush;
    from: Point;
    to: Point;
    /** En pixeles de la foto, no de la pantalla. */
    radius: number;
    background: BackgroundSample;
}

export const pixelsOf = (canvas: HTMLCanvasElement) => canvas.getContext('2d', { willReadFrequently: true });

/** Un pedazo de trazo sobre el recorte. */
export function paintStroke(canvas: HTMLCanvasElement, original: HTMLCanvasElement, { brush, from, to, radius, background }: BrushStroke): void {
    const ctx = pixelsOf(canvas);
    if (!ctx) return;

    if (brush === 'smart') {
        const x = Math.max(0, Math.floor(Math.min(from.x, to.x) - radius));
        const y = Math.max(0, Math.floor(Math.min(from.y, to.y) - radius));
        const width = Math.min(canvas.width, Math.ceil(Math.max(from.x, to.x) + radius)) - x;
        const height = Math.min(canvas.height, Math.ceil(Math.max(from.y, to.y) + radius)) - y;
        const source = pixelsOf(original);
        if (width <= 0 || height <= 0 || !source) return;
        const target = ctx.getImageData(x, y, width, height);
        smartRestore({
            target: target.data,
            source: source.getImageData(x, y, width, height).data,
            width,
            height,
            from: { x: from.x - x, y: from.y - y },
            to: { x: to.x - x, y: to.y - y },
            radius,
            background,
        });
        ctx.putImageData(target, x, y);
        return;
    }

    ctx.save();
    ctx.globalCompositeOperation = brush === 'erase' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = brush === 'erase' ? '#000' : ctx.createPattern(original, 'no-repeat') ?? 'transparent';
    ctx.lineWidth = radius * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    // Un toque sin mover también pinta: con la punta redonda basta una línea mínima
    ctx.lineTo(to.x + (from.x === to.x && from.y === to.y ? 0.01 : 0), to.y);
    ctx.stroke();
    ctx.restore();
}
