'use client';

import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import Portal from '@/components/ui/Portal';
import { useModalDialog } from '@/hooks/useModalDialog';

interface SheetProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
    /** Para formularios con varios campos. */
    wide?: boolean;
}

/** Ventana que sube desde abajo en el celular y sale al centro en la computadora. Se muestra mientras está montada. */
export default function Sheet({ title, onClose, children, footer, wide = false }: SheetProps) {
    const ref = useModalDialog<HTMLDivElement>(true, onClose);
    return (
        <Portal>
            <div
                className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 sm:items-center sm:p-4"
                onClick={(event) => event.target === event.currentTarget && onClose()}
            >
                <div
                    ref={ref}
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                    tabIndex={-1}
                    className={`flex max-h-[85dvh] w-full flex-col !outline-none rounded-t-3xl border-t border-white/[0.12] bg-[#0a0c10] animate-in fade-in slide-in-from-bottom-4 duration-200 motion-reduce:animate-none sm:rounded-3xl sm:border ${wide ? 'sm:max-w-xl' : 'sm:max-w-md'}`}
                >
                    <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-2">
                        <h2 className="min-w-0 truncate text-base font-black text-white">{title}</h2>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Cerrar"
                            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-400 hover:bg-white/10 hover:text-white active:scale-95 transition-all"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                    {children}
                    <div className="shrink-0 px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
                </div>
            </div>
        </Portal>
    );
}
