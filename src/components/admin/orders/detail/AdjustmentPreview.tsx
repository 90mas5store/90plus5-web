import Facts, { type Fact } from '@/components/admin/ui/Facts';
import { NOTICE } from '@/components/admin/ui/styles';
import { formatLempiras } from '@/lib/accounting/report';
import type { OrderMoney } from './types';

interface AdjustmentPreviewProps {
    money: OrderMoney;
    /** Cuánto sube o baja el total. */
    change: number;
    extra?: Fact | false;
}

/** Cómo queda el pedido antes de guardar un ajuste. */
export default function AdjustmentPreview({ money, change, extra }: AdjustmentPreviewProps) {
    const total = Math.max(0, money.total + change);
    const credit = money.paid - total;
    return (
        <div>
            <Facts items={[{ label: 'Nuevo total', value: formatLempiras(total), strong: true }, { label: 'Falta cobrar', value: formatLempiras(Math.max(0, -credit)) }, extra]} />
            {credit > 0.01 && <p className={NOTICE}>El cliente ya pagó {formatLempiras(money.paid)}: le quedan {formatLempiras(credit)} a favor.</p>}
        </div>
    );
}
