'use client';

import { useState } from 'react';
import { Ban, Check } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Sheet from '@/components/admin/ui/Sheet';
import { HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { isCancelledOrder, isStepReachable, lifecycleSteps, normalizeOrderStatus, type OrderDetailData } from './types';

interface OrderStatusSheetProps {
    order: OrderDetailData;
    settled: boolean;
    onPick: (status: string) => void;
    onClose: () => void;
}

/** Mover el pedido a una etapa a mano: volver atrás o pasar a la siguiente. */
export default function OrderStatusSheet({ order, settled, onPick, onClose }: OrderStatusSheetProps) {
    const [cancelling, setCancelling] = useState(false);
    const current = normalizeOrderStatus(order.status);
    if (cancelling) {
        return (
            <ConfirmDialog
                open
                title="¿Cancelar este pedido?"
                message="Le avisamos al cliente por correo y deja de contar en las ventas."
                confirmLabel="Cancelar el pedido"
                onConfirm={() => onPick('Cancelled')}
                onCancel={onClose}
            />
        );
    }
    return (
        <Sheet
            title="Cambiar etapa"
            onClose={onClose}
            footer={
                !isCancelledOrder(order.status) && (
                    <button type="button" onClick={() => setCancelling(true)} className={`${TEXT_BUTTON} w-full justify-center hover:text-rose-400`}>
                        <Ban aria-hidden className="h-4 w-4" />
                        Cancelar el pedido
                    </button>
                )
            }
        >
            <div className="overflow-y-auto px-5">
                <p className={HINT}>El cliente recibe un correo con cada cambio.</p>
                <ol className="mt-1 divide-y divide-white/[0.06]">
                    {lifecycleSteps(order.fulfillment_type).map(({ key, label }, index) => {
                        const isCurrent = key === current;
                        return (
                            <li key={key}>
                                <button
                                    type="button"
                                    disabled={isCurrent || !isStepReachable(order, key, settled)}
                                    onClick={() => onPick(key)}
                                    className={`flex min-h-12 w-full items-center gap-3 text-left text-sm font-semibold transition-colors ${isCurrent ? 'text-white' : 'text-neutral-200 hover:text-white disabled:text-neutral-500'}`}
                                >
                                    <span className="w-5 text-neutral-500">{index + 1}</span>
                                    <span className="min-w-0 flex-1">{label}</span>
                                    {key === 'pending_second_payment' && settled && <span className="text-xs font-normal text-neutral-400">Ya pagó todo</span>}
                                    {isCurrent && <Check aria-label="Etapa actual" className="h-4 w-4 text-primary" />}
                                </button>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </Sheet>
    );
}
