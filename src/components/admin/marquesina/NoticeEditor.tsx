import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import IconButton from '@/components/admin/ui/IconButton';
import Switch from '@/components/admin/ui/Switch';
import type { MarqueeItem } from '@/lib/config/marquee';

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
                <Switch inline label={`Aviso ${position + 1}`} checked={item.active} onChange={(active) => onChange({ active })} />
                <div className="-mr-2 flex">
                    <IconButton icon={ChevronUp} label={`Subir ${name}`} disabled={position === 0} onClick={() => onMove(-1)} />
                    <IconButton icon={ChevronDown} label={`Bajar ${name}`} disabled={position === total - 1} onClick={() => onMove(1)} />
                    <IconButton icon={Trash2} label={`Quitar ${name}`} danger disabled={total === 1} onClick={onRemove} />
                </div>
            </div>
            <div className={`grid grid-cols-2 gap-3 sm:grid-cols-[1fr_2fr_1fr] ${item.active ? '' : 'opacity-60'}`}>
                <Field label="Destacado">
                    {(id) => <input id={id} value={item.highlight} maxLength={50} placeholder="Ej: Envíos" onChange={(e) => onChange({ highlight: e.target.value })} className={CONTROL} />}
                </Field>
                <Field label="Texto" className="order-first col-span-2 sm:order-none sm:col-span-1">
                    {(id) => <input id={id} value={item.text} maxLength={250} onChange={(e) => onChange({ text: e.target.value })} className={CONTROL} />}
                </Field>
                <Field label="Lleva a">
                    {(id) => <input id={id} value={item.href} maxLength={300} placeholder="/catalogo" onChange={(e) => onChange({ href: e.target.value })} className={CONTROL} />}
                </Field>
            </div>
        </li>
    );
}
