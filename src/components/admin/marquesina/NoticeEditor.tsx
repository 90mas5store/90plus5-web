import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { INPUT } from '@/components/admin/surfaces';
import type { MarqueeItem } from '@/lib/config/marquee';

const LABEL = 'text-xs font-semibold text-neutral-300';
const ICON_BUTTON = 'grid h-9 w-9 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-30';

interface NoticeEditorProps {
    item: MarqueeItem;
    position: number;
    total: number;
    onChange: (patch: Partial<MarqueeItem>) => void;
    onMove: (step: -1 | 1) => void;
    onRemove: () => void;
}

/** Un aviso: destacado, texto, página a la que lleva y su lugar en la lista. */
export default function NoticeEditor({ item, position, total, onChange, onMove, onRemove }: NoticeEditorProps) {
    const name = `aviso ${position + 1}`;
    return (
        <li className="py-4 first:pt-0">
            <div className="mb-2 flex items-center justify-between gap-3">
                <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-bold text-white">
                    <input type="checkbox" checked={item.active} onChange={(e) => onChange({ active: e.target.checked })} className="h-4 w-4 accent-white" />
                    Mostrar {name}
                </label>
                <div className="flex">
                    <button type="button" aria-label={`Subir ${name}`} disabled={position === 0} onClick={() => onMove(-1)} className={ICON_BUTTON}><ChevronUp className="h-4 w-4" /></button>
                    <button type="button" aria-label={`Bajar ${name}`} disabled={position === total - 1} onClick={() => onMove(1)} className={ICON_BUTTON}><ChevronDown className="h-4 w-4" /></button>
                    <button type="button" aria-label={`Quitar ${name}`} disabled={total === 1} onClick={onRemove} className={ICON_BUTTON}><Trash2 className="h-4 w-4" /></button>
                </div>
            </div>
            <div className={`grid gap-3 sm:grid-cols-[1fr_2fr_1fr] ${item.active ? '' : 'opacity-60'}`}>
                <label className={LABEL}>
                    Destacado
                    <input value={item.highlight} maxLength={50} placeholder="Ej: Envíos" onChange={(e) => onChange({ highlight: e.target.value })} className={`${INPUT} mt-1.5`} />
                </label>
                <label className={LABEL}>
                    Texto
                    <input value={item.text} maxLength={250} onChange={(e) => onChange({ text: e.target.value })} className={`${INPUT} mt-1.5`} />
                </label>
                <label className={LABEL}>
                    Lleva a (opcional)
                    <input value={item.href} maxLength={300} placeholder="/catalogo" onChange={(e) => onChange({ href: e.target.value })} className={`${INPUT} mt-1.5`} />
                </label>
            </div>
        </li>
    );
}
