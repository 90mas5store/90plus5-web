import { useId, type ReactNode } from 'react';
import { HINT, LABEL } from './styles';

interface FieldProps {
    label: string;
    hint?: ReactNode;
    className?: string;
    children: (id: string) => ReactNode;
}

/** Etiqueta, control y ayuda, siempre en el mismo orden. */
export default function Field({ label, hint, className = '', children }: FieldProps) {
    const id = useId();
    return (
        <div className={`min-w-0 space-y-1.5 ${className}`}>
            <label htmlFor={id} className={`block ${LABEL}`}>
                {label}
            </label>
            {children(id)}
            {hint && <div className={HINT}>{hint}</div>}
        </div>
    );
}
