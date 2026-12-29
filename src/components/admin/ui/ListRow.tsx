import type { ReactNode } from 'react';
import Link from 'next/link';
import Thumb from './Thumb';

interface ListRowProps {
    title: ReactNode;
    /** Datos cortos de la fila. Los vacíos se saltan y el resto se separa con «·». */
    details?: (string | false | null | undefined)[];
    image?: string | null;
    /** Ícono cuando no hay imagen. */
    icon?: ReactNode;
    /** Escudos y logos se ven completos; las fotos llenan el cuadro. */
    fit?: 'cover' | 'contain';
    /** Algo apagado u oculto se ve atenuado. */
    dimmed?: boolean;
    /** Lo que se abre al tocar la fila. */
    onOpen?: () => void;
    /** O la pantalla a la que lleva. */
    href?: string;
    openLabel?: string;
    /** Estado principal, junto al título. */
    badge?: ReactNode;
    /** Dato principal a la derecha, por ejemplo un monto. */
    value?: ReactNode;
    /** Botones de la fila. */
    children?: ReactNode;
}

/** Fila de cualquier lista del admin, igual en celular y computadora. */
export default function ListRow({ title, details = [], image, icon, fit = 'contain', dimmed, onOpen, href, openLabel, badge, value, children }: ListRowProps) {
    const detail = details.filter(Boolean).join(' · ');
    const body = (
        <>
            {(image || icon) && (
                <Thumb image={image} fit={fit}>
                    {icon}
                </Thumb>
            )}
            <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-white">
                    <span className="min-w-0 break-words">{title}</span>
                    {badge}
                </span>
                {detail && <span className="mt-0.5 block break-words text-xs text-neutral-400">{detail}</span>}
            </span>
            {value != null && <span className="shrink-0 text-right text-sm font-bold text-white">{value}</span>}
        </>
    );
    const layout = `flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2.5 text-left ${dimmed ? 'opacity-50' : ''}`;
    return (
        <li className="flex items-center gap-1">
            {href ? (
                <Link href={href} onClick={onOpen} aria-label={openLabel} className={`${layout} transition-opacity active:opacity-70`}>
                    {body}
                </Link>
            ) : onOpen ? (
                <button type="button" onClick={onOpen} aria-label={openLabel} className={`${layout} cursor-pointer transition-opacity active:opacity-70`}>
                    {body}
                </button>
            ) : (
                <div className={layout}>{body}</div>
            )}
            {children}
        </li>
    );
}
