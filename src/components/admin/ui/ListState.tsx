import type { ReactNode } from 'react';
import { ADD_BUTTON } from './styles';

const ROWS = [0, 1, 2, 3];

/** Mientras carga: filas con la misma altura que tendrán las de verdad. */
export function ListLoading({ label }: { label: string }) {
    return (
        <div role="status" aria-label={label} className="divide-y divide-white/[0.06]">
            {ROWS.map((row) => (
                <div key={row} className="flex min-h-16 items-center gap-3 motion-safe:animate-pulse">
                    <span className="h-11 w-11 rounded-lg bg-white/[0.06]" />
                    <span className="h-3 w-2/5 rounded bg-white/[0.06]" />
                </div>
            ))}
        </div>
    );
}

export function ListEmpty({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <div className="px-4 py-10 text-center">
            <p className="text-sm font-bold text-white">{title}</p>
            {children && <div className="mt-1 text-xs text-neutral-400">{children}</div>}
        </div>
    );
}

/** Cuando no cargó: nada para editar, así no se guarda encima de lo que sí existe. */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
    return (
        <ListEmpty title="No se pudo cargar">
            <button type="button" onClick={onRetry} className={ADD_BUTTON}>
                Probar de nuevo
            </button>
        </ListEmpty>
    );
}
