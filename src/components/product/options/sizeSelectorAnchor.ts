export const SIZE_SELECTOR_ID = 'selector-talla';

/** Lleva al cliente a las tallas y enfoca la primera. Devuelve false si no hay tallas que elegir. */
export function focusSizeSelector(): boolean {
    const section = document.getElementById(SIZE_SELECTOR_ID);
    const target = section?.querySelector<HTMLElement>('[role="radio"], [role="slider"]');
    if (!section || !target) return false;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    target.focus({ preventScroll: true });
    return true;
}
