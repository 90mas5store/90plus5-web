import { ArrowDown, ArrowUp } from 'lucide-react';
import IconButton from '@/components/admin/ui/IconButton';

/** Sube o baja una fila. El orden es el que ve el cliente. */
export default function OrderButtons({ name, index, total, onMove }: { name: string; index: number; total: number; onMove: (index: number, step: -1 | 1) => void }) {
    return (
        <>
            <IconButton icon={ArrowUp} label={`Subir ${name}`} disabled={index === 0} onClick={() => onMove(index, -1)} />
            <IconButton icon={ArrowDown} label={`Bajar ${name}`} disabled={index === total - 1} onClick={() => onMove(index, 1)} />
        </>
    );
}
