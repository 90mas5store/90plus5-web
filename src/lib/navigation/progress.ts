const START_EVENT = 'navigation:start';

/** Avisa que empieza un cambio de página hecho por código (los enlaces se detectan solos). */
export function startNavigationProgress(): void {
    window.dispatchEvent(new Event(START_EVENT));
}

/** ¿Este clic lleva a otra página de la tienda en la misma pestaña? */
function leavesPage(event: MouseEvent): boolean {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || link.target === '_blank' || link.hasAttribute('download') || link.dataset.inPage !== undefined) return false;
    const url = new URL(link.href, window.location.href);
    return (
        url.origin === window.location.origin &&
        url.pathname + url.search !== window.location.pathname + window.location.search
    );
}

export function onNavigationStart(callback: () => void): () => void {
    const handleClick = (event: MouseEvent) => {
        if (leavesPage(event)) callback();
    };
    document.addEventListener('click', handleClick);
    window.addEventListener(START_EVENT, callback);
    return () => {
        document.removeEventListener('click', handleClick);
        window.removeEventListener(START_EVENT, callback);
    };
}
