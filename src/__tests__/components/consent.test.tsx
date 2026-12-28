import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
    usePathname: () => '/catalogo',
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/analytics/exclusion', () => ({ isAnalyticsExcluded: () => false }));

import AnalyticsTracker, { sendAnalyticsEvent, trackPurchaseOnce } from '@/components/analytics/AnalyticsTracker';
import CookieConsent from '@/components/CookieConsent';
import { CONSENT_STORAGE_KEY, reopenConsent } from '@/lib/privacy/consent';

const sendBeacon = vi.fn(() => true);

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    sendBeacon.mockClear();
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});

const mount = () => render(<><CookieConsent /><AnalyticsTracker /></>);

describe('permiso de medición', () => {
    it('no envía ni guarda nada antes de la respuesta, y al aceptar envía lo que esperaba', () => {
        mount();
        act(() => sendAnalyticsEvent('search', { query: 'honduras' }));
        expect(sendBeacon).not.toHaveBeenCalled();
        expect(sessionStorage.length).toBe(0);

        fireEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
        expect(sendBeacon).toHaveBeenCalledTimes(2);
        expect(screen.queryByRole('button', { name: 'Aceptar' })).toBeNull();
    });

    it('al rechazar descarta lo pendiente y deja de medir', () => {
        mount();
        fireEvent.click(screen.getByRole('button', { name: 'Solo necesarias' }));
        act(() => {
            sendAnalyticsEvent('search', {});
            trackPurchaseOnce('ABC', {});
        });
        expect(sendBeacon).not.toHaveBeenCalled();
        expect(sessionStorage.length).toBe(0);
    });

    it('se puede reabrir para cambiar la decisión', () => {
        localStorage.setItem(CONSENT_STORAGE_KEY, 'essential');
        mount();
        expect(screen.queryByRole('region', { name: 'Permiso de medición' })).toBeNull();
        act(() => reopenConsent());
        fireEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
        expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBe('all');
    });
});
