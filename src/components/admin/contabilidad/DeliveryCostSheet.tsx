'use client';

import { useState } from 'react';
import { saveDeliveryCostsAction } from '@/app/admin/accounting-actions';
import { PRIMARY } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import Sheet from '@/components/admin/ui/Sheet';
import Switch from '@/components/admin/ui/Switch';
import useToastMessage from '@/hooks/useToastMessage';
import type { AccountingReport } from '@/lib/accounting/types';

interface DeliveryCostSheetProps {
    current: AccountingReport['delivery'];
    onSaved: () => void;
    onClose: () => void;
}

export default function DeliveryCostSheet({ current, onSaved, onClose }: DeliveryCostSheetProps) {
    const toast = useToastMessage();
    const [costs, setCosts] = useState(current);
    const [everything, setEverything] = useState(false);
    const [busy, setBusy] = useState(false);

    const save = async () => {
        setBusy(true);
        try {
            const result = await saveDeliveryCostsAction(costs, everything);
            if (result.success === false) return toast.error(result.error);
            toast.success('Costo de entrega guardado');
            onSaved();
            onClose();
        } catch {
            toast.error('No hay conexión. Volvé a intentar.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet
            title="¿Cuánto te cuesta entregar?"
            onClose={onClose}
            footer={
                <button type="button" onClick={save} disabled={busy} aria-busy={busy} className={`${PRIMARY} min-h-11 w-full`}>
                    Guardar
                </button>
            }
        >
            <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-2">
                <Field label="Cuando le cobrás envío al cliente" hint="Lo que le pagás a la empresa de envíos por pedido.">
                    {(id) => <MoneyInput id={id} value={costs.charged} onChange={(charged) => setCosts({ ...costs, charged })} />}
                </Field>
                <Field label="Cuando no se lo cobrás" hint="Dejalo en 0 si lo entregás vos.">
                    {(id) => <MoneyInput id={id} value={costs.free} onChange={(free) => setCosts({ ...costs, free })} />}
                </Field>
                <Switch
                    checked={everything}
                    onChange={setEverything}
                    label="Cambiar también los pedidos anteriores"
                    hint={everything ? 'Se recalcula la ganancia de todos los meses.' : 'Vale para los pedidos desde hoy.'}
                />
            </div>
        </Sheet>
    );
}
