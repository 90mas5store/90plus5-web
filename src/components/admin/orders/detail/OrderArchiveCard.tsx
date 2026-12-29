'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { Archive, RotateCcw } from 'lucide-react';
import { setOrderArchivedAction } from '@/app/admin/actions';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { SECONDARY } from '@/components/admin/surfaces';
import Portal from '@/components/ui/Portal';
import { formatDate } from '@/lib/utils';

export interface OrderArchiveCardProps {
    orderId: string;
    archivedAt?: string | null;
    archivedBy?: string | null;
}

/** Saca un pedido de listados y reportes, o lo devuelve. No borra nada. */
export default function OrderArchiveCard({ orderId, archivedAt, archivedBy }: OrderArchiveCardProps) {
    const router = useRouter();
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const archived = Boolean(archivedAt);

    const change = async () => {
        setBusy(true);
        try {
            const result = await setOrderArchivedAction(orderId, !archived);
            if (!result.success) {
                toast.error(result.error ?? 'No se pudo guardar el cambio');
                return;
            }
            toast.success(archived ? 'Pedido restaurado' : 'Pedido archivado');
            if (!archived) router.push('/admin/orders');
            router.refresh();
        } catch {
            toast.error('No se pudo guardar. Revisá tu conexión.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#0a0c10]/60 px-4 py-4 sm:px-5">
            <p className="text-xs leading-relaxed text-neutral-400">
                {archived
                    ? `Archivado el ${formatDate(archivedAt)}${archivedBy ? ` por ${archivedBy}` : ''}. No cuenta en reportes y el cliente no puede verlo ni pagarlo.`
                    : 'Archivalo si es una prueba o un duplicado. Sale de la lista y de los reportes, y podés restaurarlo cuando quieras.'}
            </p>
            <button type="button" onClick={() => (archived ? void change() : setConfirming(true))} disabled={busy} className={`${SECONDARY} disabled:opacity-50`}>
                {archived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                {busy ? 'Guardando…' : archived ? 'Restaurar pedido' : 'Archivar pedido'}
            </button>
            <Portal>
                <ConfirmDialog
                    open={confirming}
                    danger={false}
                    title="¿Archivar este pedido?"
                    message="Sus ventas y pagos dejarán de contar en los reportes, y el cliente no podrá verlo ni pagarlo. Podés restaurarlo desde la Papelera."
                    confirmLabel="Archivar"
                    onConfirm={() => void change()}
                    onCancel={() => setConfirming(false)}
                />
            </Portal>
        </section>
    );
}
