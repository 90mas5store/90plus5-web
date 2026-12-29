import type { ReactNode } from 'react';
import { PRIMARY } from '@/components/admin/surfaces';
import { HINT } from './styles';

interface FormFooterProps {
    saving: boolean;
    /** Falta algo o hay un dato que no se puede guardar. */
    disabled?: boolean;
    submitLabel?: string;
    /** Cuándo se guardó por última vez. */
    updatedAt?: string | null;
    /** Acciones secundarias. */
    children?: ReactNode;
}

const DATE = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeStyle: 'short' });

/** Cierre de un formulario dentro de su tarjeta: guardar, lo secundario y la última vez que se guardó. */
export default function FormFooter({ saving, disabled = false, submitLabel = 'Guardar cambios', updatedAt, children }: FormFooterProps) {
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4">
            <button type="submit" disabled={saving || disabled} aria-busy={saving} className={`${PRIMARY} min-h-11`}>
                {saving ? 'Guardando…' : submitLabel}
            </button>
            {children}
            {updatedAt && <p className={HINT}>Último cambio: {DATE.format(new Date(updatedAt))}</p>}
        </div>
    );
}
