import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useReturnToList } from '@/hooks/useReturnToList';
import { finishReturn, isReturning, registerPath, trackReturns } from '@/lib/navigation/internalHistory';
import type { Product } from '@/lib/types';

const LIST = '/catalogo?orden=newest';
const products = Array.from({ length: 79 }, (_, i) => ({ id: String(i) }) as Product);
const scrollTo = vi.fn();
let stopTracking = () => {};

/** Baja por el listado y abre un producto. */
function openProduct() {
    window.history.replaceState(null, '', LIST);
    vi.stubGlobal('scrollY', 4200);
    const { result, unmount } = renderHook(() => useReturnToList());
    const stop = result.current.rememberList({ firstPage: 1, total: 120, products, searchMeta: undefined });
    fireEvent.click(document.querySelector('a')!);
    stop();
    unmount();
    window.history.replaceState(null, '', '/producto/camisa');
}

function goTo(href: string, { back }: { back: boolean }) {
    window.history.replaceState(null, '', href);
    if (back) act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    return renderHook(() => useReturnToList()).result.current.returnedList;
}

describe('volver al catálogo', () => {
    beforeEach(() => {
        sessionStorage.clear();
        scrollTo.mockClear();
        vi.stubGlobal('scrollTo', scrollTo);
        document.body.innerHTML = '<a href="#producto">Camisa</a>';
        stopTracking = trackReturns();
    });
    afterEach(() => {
        stopTracking();
        finishReturn();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('con Atrás devuelve todo lo cargado y el lugar donde iba', () => {
        openProduct();
        expect(goTo(LIST, { back: true })).toMatchObject({ firstPage: 1, total: 120, products });
        expect(scrollTo).toHaveBeenCalledWith({ top: 4200, behavior: 'instant' });
    });

    it('por un enlace empieza desde el principio, aunque antes se haya vuelto con Atrás', () => {
        openProduct();
        expect(goTo(LIST, { back: false })).toBeNull();
        goTo(LIST, { back: true });
        expect(goTo(LIST, { back: false })).toBeNull();
    });

    it('si se fue de la página a la que volvió, entrar de nuevo por un enlace empieza de cero', () => {
        window.history.replaceState(null, '', LIST);
        window.dispatchEvent(new PopStateEvent('popstate'));
        registerPath('/catalogo');
        expect(isReturning()).toBe(true);
        registerPath('/producto/camisa');
        registerPath('/catalogo');
        expect(isReturning()).toBe(false);
    });

    it('al volver de una búsqueda, que es la misma página, también devuelve el listado', () => {
        window.history.replaceState(null, '', '/catalogo');
        document.body.innerHTML = '<form role="search"></form>';
        vi.stubGlobal('scrollY', 4200);
        const { result } = renderHook(() => useReturnToList());
        result.current.rememberList({ firstPage: 1, total: 120, products, searchMeta: undefined });
        fireEvent.submit(document.querySelector('form')!);

        window.history.replaceState(null, '', '/catalogo?query=motagua');
        act(() => void expect(result.current.takeReturnedList()).toBeNull());

        window.history.replaceState(null, '', '/catalogo');
        window.dispatchEvent(new PopStateEvent('popstate'));
        act(() => void expect(result.current.takeReturnedList()).toMatchObject({ total: 120, products }));
        expect(scrollTo).toHaveBeenLastCalledWith({ top: 4200, behavior: 'instant' });
        expect(isReturning()).toBe(false);
    });

    it('no mezcla listados distintos', () => {
        openProduct();
        expect(goTo('/catalogo', { back: true })).toBeNull();
        expect(scrollTo).not.toHaveBeenCalled();
    });

    it('un listado viejo se pide de nuevo', () => {
        openProduct();
        vi.useFakeTimers({ now: Date.now() + 31 * 60 * 1000 });
        expect(goTo(LIST, { back: true })).toBeNull();
    });
});
