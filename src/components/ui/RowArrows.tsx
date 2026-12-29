import { ChevronLeft, ChevronRight } from 'lucide-react';

const ARROW = 'flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] text-white transition hover:bg-white/[0.14] active:scale-90 disabled:opacity-30';

interface RowArrowsProps {
    label: string;
    edges: { start: boolean; end: boolean };
    onMove: (direction: 1 | -1) => void;
    className?: string;
}

/** Flechas de una fila deslizable. Solo donde hay mouse: en celular se usa el dedo. */
export default function RowArrows({ label, edges, onMove, className = '' }: RowArrowsProps) {
    if (edges.start && edges.end) return null;
    return (
        <div className={`hidden gap-2 [@media(hover:hover)]:flex ${className}`}>
            <button type="button" aria-label={`${label}: anteriores`} disabled={edges.start} onClick={() => onMove(-1)} className={ARROW}>
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label={`${label}: siguientes`} disabled={edges.end} onClick={() => onMove(1)} className={ARROW}>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
        </div>
    );
}
