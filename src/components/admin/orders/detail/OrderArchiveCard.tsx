'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, RotateCcw } from 'lucide-react';
import { setOrderArchivedAction } from '@/app/admin/actions';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD } from '@/components/admin/surfaces';
import { ADD_BUTTON, HINT } from '@/components/admin/ui/styles';
import { useSubmit } from '@/hooks/useSubmit';
import useToastMessage from '@/hooks/useToastMessage';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { formatDate } from '@/lib/utils';

interface OrderArchiveCardProps {
    orderId: string;
    archivedAt?: string | null;
    archivedBy?: string | null;
}

/** Saca un pedido de listados y reportes, o lo devuelve. No borra nada. */
export default function OrderArchiveCard({ orderId, archivedAt, archivedBy }: OrderArchiveCardProps) {
    const router = useRouter();
    const toast = useToastMessage();
    const { saving, submit } = useSubmit();
    const [confirming, setConfirming] = useState(false);
    const archived = Boolean(archivedAt);
    const Icon = archived ? RotateCcw : Archive;

    const change = () =>
        submit(
            () => setOrderArchivedAction(orderId, !archived),
            () => {
                toast.success(archived ? 'Pedido restaurado' : 'Pedido archivado');
                if (!archived) router.push(ADMIN_ROUTES.orders);
                router.refresh();
            },
        );

    return (
        <section className={`${CARD} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}>
            <p className={HINT} suppressHydrationWarning>
                {archived
                    ? `Archivado el ${formatDate(archivedAt)}${archivedBy ? ` por ${archivedBy}` : ''}. No cuenta en reportes y el cliente no puede verlo ni pagarlo.`
                    : 'Archivalo si es una prueba o está repetido. Sale de la lista y de los reportes, y podés restaurarlo cuando querás.'}
            </p>
            <button type="button" onClick={() => (archived ? void change() : setConfirming(true))} disabled={saving} className={`${ADD_BUTTON} shrink-0`}>
                <Icon aria-hidden className="h-4 w-4" />
                {saving ? 'Guardando…' : archived ? 'Restaurar pedido' : 'Archivar pedido'}
            </button>
            <ConfirmDialog
                open={confirming}
                danger={false}
                title="¿Archivar este pedido?"
                message="Sus ventas y pagos dejarán de contar en los reportes, y el cliente no podrá verlo ni pagarlo. Podés restaurarlo desde la Papelera."
                confirmLabel="Archivar"
                onConfirm={() => void change()}
                onCancel={() => setConfirming(false)}
            />
        </section>
    );
}
