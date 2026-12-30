import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBackToClose } from '@/hooks/useBackToClose';
import { isReturning, leaveOverlay, trackReturns } from '@/lib/navigation/internalHistory';

const goBack = () =>
    act(async () => {
        const done = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
        window.history.back();
        await done;
    });

describe('Atrás en una ventana a pantalla completa', () => {
    let stop: () => void;
    beforeEach(() => {
        window.history.pushState({}, '', '/catalogo');
        stop = trackReturns();
    });
    afterEach(() => stop());

    it('la cierra y deja la misma página, sin contarlo como volver a ella', async () => {
        const onClose = vi.fn();
        const { unmount } = renderHook(() => useBackToClose(true, onClose));

        await goBack();
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(window.location.pathname).toBe('/catalogo');
        expect(isReturning()).toBe(false);
        unmount();
    });

    it('al cancelar retira su entrada del historial', async () => {
        const onClose = vi.fn();
        const { rerender } = renderHook(({ open }) => useBackToClose(open, onClose), { initialProps: { open: true } });
        const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
        rerender({ open: false });
        await popped;

        expect(onClose).not.toHaveBeenCalled();
        expect(isReturning()).toBe(false);
        expect(window.history.state).toEqual({});
    });

    it('al ir a un resultado, la página nueva ocupa esa entrada', () => {
        const back = vi.spyOn(window.history, 'back');
        const { rerender } = renderHook(({ open }) => useBackToClose(open, vi.fn()), { initialProps: { open: true } });

        expect(leaveOverlay()).toBe(true);
        rerender({ open: false });
        expect(back).not.toHaveBeenCalled();
        expect(leaveOverlay()).toBe(false);
        back.mockRestore();
    });
});
