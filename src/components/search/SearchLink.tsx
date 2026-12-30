import type { ComponentPropsWithoutRef, MouseEvent } from 'react';

interface SearchLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'onClick'> {
    href: string;
    onOpen: (href: string) => void;
}

/** Enlace del buscador: se puede abrir en otra pestaña; con un toque normal cierra el buscador y navega. */
export default function SearchLink({ href, onOpen, ...props }: SearchLinkProps) {
    const handleClick = (event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(href);
    };
    return <a {...props} href={href} onClick={handleClick} />;
}
