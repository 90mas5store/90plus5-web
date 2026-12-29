'use client';

import { PRIMARY } from '@/components/admin/surfaces';
import Sheet from '@/components/admin/ui/Sheet';
import { ADD_BUTTON } from '@/components/admin/ui/styles';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
    /** Borrar o quitar: el botón va en rojo. */
    danger?: boolean;
}

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirmar', onConfirm, onCancel, danger = true }: ConfirmDialogProps) {
    if (!open) return null;
    return (
        <Sheet
            title={title}
            onClose={onCancel}
            footer={
                <div className="flex gap-2">
                    <button type="button" onClick={onCancel} className={`${ADD_BUTTON} flex-1`}>
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onConfirm();
                            onCancel();
                        }}
                        className={`${PRIMARY} min-h-11 flex-1 ${danger ? '!bg-rose-600 !text-white hover:!bg-rose-500' : ''}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            }
        >
            <p className="overflow-y-auto px-5 py-2 text-sm leading-relaxed text-neutral-300">{message}</p>
        </Sheet>
    );
}
