'use client';

import { useState } from 'react';
import { Trash2, ChevronDown } from 'lucide-react';
import DeleteOrderButton from '@/components/admin/DeleteOrderButton';

export interface OrderDangerZoneProps {
    orderId: string;
    orderRef: string;
}

export default function OrderDangerZone({ orderId, orderRef }: OrderDangerZoneProps) {
    const [open, setOpen] = useState(false);

    return (
        <section
            id="danger-zone"
            className="bg-[#0a0c10]/60 backdrop-blur-xl border border-rose-500/15 rounded-2xl overflow-hidden relative"
        >
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-rose-500/[0.04] transition-colors"
            >
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-400/80">
                    <Trash2 className="w-3.5 h-3.5" />
                    Zona de peligro · Eliminar pedido
                </span>
                <ChevronDown
                    className={`w-4 h-4 text-rose-400/60 transition-transform ${open ? 'rotate-180' : ''}`}
                />
            </button>

            {open && (
                <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-rose-500/10 space-y-3">
                    <p className="text-xs text-neutral-400 leading-relaxed">
                        Elimina este pedido de forma permanente junto con sus pagos, notas e historial. Útil para limpiar
                        pedidos de prueba sin afectar estadísticas. Esta acción{' '}
                        <strong className="text-rose-400">no se puede deshacer</strong>.
                    </p>
                    <DeleteOrderButton orderId={orderId} orderRef={orderRef} />
                </div>
            )}
        </section>
    );
}
