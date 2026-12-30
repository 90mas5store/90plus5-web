import { afterEach, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useFitAboveKeyboard } from '@/hooks/useFitAboveKeyboard';

afterEach(() => vi.unstubAllGlobals());

it('la ventana ocupa solo lo que el teclado deja libre y vuelve al cerrarlo', () => {
    const viewport = Object.assign(new EventTarget(), { offsetTop: 0, height: 812 });
    vi.stubGlobal('visualViewport', viewport);
    vi.stubGlobal('innerHeight', 812);
    const element = document.createElement('div');
    renderHook(() => useFitAboveKeyboard({ current: element }, true));
    expect(element.style.height).toBe('812px');
    expect(element.hasAttribute('data-keyboard')).toBe(false);

    Object.assign(viewport, { offsetTop: 40, height: 470 });
    viewport.dispatchEvent(new Event('resize'));
    expect([element.style.top, element.style.height]).toEqual(['40px', '470px']);
    expect(element.hasAttribute('data-keyboard')).toBe(true);

    Object.assign(viewport, { offsetTop: 0, height: 812 });
    viewport.dispatchEvent(new Event('resize'));
    expect(element.hasAttribute('data-keyboard')).toBe(false);
});
