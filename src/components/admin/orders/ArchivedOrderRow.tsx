'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { RotateCcw } from 'lucide-react';
import { setOrderArchivedAction } from '@/app/admin/actions';
import { SECONDARY } from '@/components/admin/surfaces';
import { formatCurrency } from '@/lib/utils';

export interface ArchivedOrder {
    id: string;
    customer_name: string | null;
    total_amount: number | null;
    archived_at: string;
    archived_by: string | null;
}

export default function ArchivedOrderRow({ order, archivedLabel, onRestored }: { order: ArchivedOrder; archivedLabel: string; onRestored: () => void }) {
    const [busy, setBusy] = useState(false);

    const restore = async () => {
        setBusy(true);
        try {
            const result = await setOrderArchivedAction(order.id, false);
            if (!result.success) {
                toast.error(result.error ?? 'No se pudo restaurar');
                return;
            }
            toast.success('Pedido restaurado');
            onRestored();
        } catch {
            toast.error('No se pudo restaurar. Revisá tu conexión.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <li className="flex items-center justify-between gap-3 p-4">
            <div className="min-w-0">
                <Link href={`/admin/orders/${order.id}`} className="font-mono font-bold text-white hover:underline">
                    #{order.id.slice(0, 8).toUpperCase()}
                </Link>
                <p className="text-xs text-neutral-500">
                    {order.customer_name || 'Sin nombre'} · {formatCurrency(Number(order.total_amount) || 0)}
                </p>
                <p className="mt-1 break-words text-xs text-neutral-500">
                    Archivado {archivedLabel}{order.archived_by && ` · ${order.archived_by}`}
                </p>
            </div>
            <button type="button" onClick={() => void restore()} disabled={busy} className={`${SECONDARY} shrink-0 disabled:opacity-50`}>
                <RotateCcw className="h-3.5 w-3.5" /> {busy ? 'Restaurando…' : 'Restaurar'}
            </button>
        </li>
    );
}
