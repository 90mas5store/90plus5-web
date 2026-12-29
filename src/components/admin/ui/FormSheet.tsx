'use client';

import { useId, type ReactNode } from 'react';
import { PRIMARY } from '@/components/admin/surfaces';
import Sheet from './Sheet';

interface FormSheetProps {
    title: string;
    submitLabel: string;
    saving?: boolean;
    disabled?: boolean;
    onSubmit: () => void;
    onClose: () => void;
    /** Acción extra junto a guardar, por ejemplo borrar. */
    secondary?: ReactNode;
    children: ReactNode;
}

/** Ventana con formulario: los campos se desplazan y el botón de guardar queda siempre a la vista. */
export default function FormSheet({ title, submitLabel, saving = false, disabled = false, onSubmit, onClose, secondary, children }: FormSheetProps) {
    const id = useId();
    return (
        <Sheet
            wide
            title={title}
            onClose={onClose}
            footer={
                <div className="flex gap-2">
                    {secondary}
                    <button type="submit" form={id} disabled={saving || disabled} aria-busy={saving} className={`${PRIMARY} min-h-11 flex-1`}>
                        {saving ? 'Guardando…' : submitLabel}
                    </button>
                </div>
            }
        >
            <form
                id={id}
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    // Los formularios de las ventanas que se abren desde esta no guardan esta
                    event.stopPropagation();
                    if (!saving && !disabled) onSubmit();
                }}
                className="grid min-h-0 grid-cols-2 content-start gap-x-3 gap-y-4 overflow-y-auto overscroll-contain px-5 py-2 [&>*]:col-span-2 [&>.half]:col-span-1"
            >
                {children}
            </form>
        </Sheet>
    );
}
