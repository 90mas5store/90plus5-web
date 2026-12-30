import type { ReactNode } from 'react';
import SearchLink from './SearchLink';

export interface ResultRowProps {
    href: string;
    optionId: string;
    /** Marcada con el teclado */
    isActive: boolean;
    onOpen: (href: string) => void;
}

/** Fila de resultado: miniatura a la izquierda, texto al centro y dato a la derecha. */
export default function ResultRow({ href, optionId, isActive, onOpen, children }: ResultRowProps & { children: ReactNode }) {
    return (
        <SearchLink
            href={href}
            onOpen={onOpen}
            role="option"
            id={optionId}
            aria-selected={isActive}
            tabIndex={-1}
            className={`group flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                isActive ? 'bg-white/[0.12] ring-1 ring-white/25' : 'hover:bg-white/5 active:bg-white/[0.08]'
            }`}
        >
            {children}
        </SearchLink>
    );
}
