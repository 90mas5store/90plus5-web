import type { LucideIcon } from 'lucide-react';

interface IconButtonProps {
    icon: LucideIcon;
    /** Qué hace, para lectores de pantalla y al pasar el cursor. */
    label: string;
    onClick?: () => void;
    /** En vez de una acción, abre esta dirección en otra pestaña. */
    href?: string;
    disabled?: boolean;
    /** Borrar, quitar o archivar. */
    danger?: boolean;
    active?: boolean;
}

/** Acción secundaria de una fila: sin caja, con área de toque de 44 px. */
export default function IconButton({ icon: Icon, label, onClick, href, disabled, danger, active }: IconButtonProps) {
    const look = `flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-all hover:bg-white/10 active:scale-95 disabled:pointer-events-none disabled:opacity-30 ${
        active ? 'text-primary' : 'text-neutral-400'
    } ${danger ? 'hover:text-rose-400' : 'hover:text-white'}`;
    if (href) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={look}>
                <Icon aria-hidden className="h-4 w-4" />
            </a>
        );
    }
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            title={label}
            className={look}
        >
            <Icon aria-hidden className="h-4 w-4" />
        </button>
    );
}
