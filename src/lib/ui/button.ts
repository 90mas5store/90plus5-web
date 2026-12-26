/**
 * Únicos dos estilos de botón de la web pública (fuente única).
 * - primary: la acción principal del bloque.
 * - secondary: cualquier otra acción.
 * El tamaño solo cambia el espacio interior, nunca el color, la forma ni el peso.
 */
export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'xs' | 'sm' | 'md';

const BASE =
    'inline-flex items-center justify-center gap-2 rounded-xl text-center transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

const VARIANTS: Record<ButtonVariant, string> = {
    primary: 'bg-white text-black font-extrabold hover:bg-neutral-200',
    secondary: 'bg-white/[0.08] text-white font-bold hover:bg-white/[0.14] backdrop-blur-md',
};

const SIZES: Record<ButtonSize, string> = {
    xs: 'px-3 py-1 text-[11px]',
    sm: 'px-4 py-2 text-xs',
    md: 'px-5 py-3 text-xs sm:text-sm',
};

/** `layout` es solo para ubicación (w-full, flex-1, shrink-0…), no para cambiar el estilo. */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', layout = ''): string {
    return [BASE, VARIANTS[variant], SIZES[size], layout].filter(Boolean).join(' ');
}
