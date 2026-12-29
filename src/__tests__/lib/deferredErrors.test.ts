import { beforeEach, describe, expect, it, vi } from 'vitest';

const { startSentry, reportError } = vi.hoisted(() => ({ startSentry: vi.fn(), reportError: vi.fn() }));
vi.mock('@/lib/monitoring/sentryBrowser', () => ({ startSentry, reportError }));

import { startDeferredErrorReporting } from '@/lib/monitoring/deferredErrors';

describe('registro de errores aplazado', () => {
    let runWhenIdle: () => void;

    beforeEach(() => {
        startSentry.mockClear();
        reportError.mockClear();
        vi.stubGlobal('requestIdleCallback', (run: () => void) => { runWhenIdle = run; return 1; });
    });

    it('no carga nada al entrar y manda después los errores que ya ocurrieron', async () => {
        startDeferredErrorReporting();
        const early = new Error('antes de cargar');
        window.dispatchEvent(new ErrorEvent('error', { error: early }));
        expect(startSentry).not.toHaveBeenCalled();

        runWhenIdle();
        await vi.waitFor(() => expect(reportError).toHaveBeenCalledWith(early));
        expect(startSentry).toHaveBeenCalledOnce();

        // Ya con el registro activo, los nuevos los atrapa él y no se mandan dos veces
        window.addEventListener('error', () => undefined);
        window.dispatchEvent(new ErrorEvent('error', { error: new Error('después') }));
        expect(reportError).toHaveBeenCalledOnce();
    });
});
