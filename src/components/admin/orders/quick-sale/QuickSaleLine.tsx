import { Trash2 } from 'lucide-react';
import Field from '@/components/admin/ui/Field';
import IconButton from '@/components/admin/ui/IconButton';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import Stepper from '@/components/admin/ui/Stepper';
import type { QuickSaleDraftItem } from './types';

interface QuickSaleLineProps {
    item: QuickSaleDraftItem;
    onChange: (change: Partial<QuickSaleDraftItem>) => void;
    onRemove: () => void;
}

export default function QuickSaleLine({ item, onChange, onRemove }: QuickSaleLineProps) {
    return (
        <li className="py-3">
            <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 break-words text-sm font-bold leading-snug text-white">{item.label}</p>
                <IconButton icon={Trash2} label={`Quitar ${item.label}`} danger onClick={onRemove} />
            </div>
            <div className="grid grid-cols-3 gap-2">
                <Field label="Cantidad">{(id) => <Stepper id={id} value={item.quantity} max={99} onChange={(quantity) => onChange({ quantity })} />}</Field>
                <Field label="Precio">{(id) => <MoneyInput id={id} value={item.unitPrice} onChange={(unitPrice) => onChange({ unitPrice })} />}</Field>
                <Field label="Costo">{(id) => <MoneyInput id={id} nullable value={item.unitCost} placeholder="—" onChange={(unitCost) => onChange({ unitCost })} />}</Field>
            </div>
        </li>
    );
}
