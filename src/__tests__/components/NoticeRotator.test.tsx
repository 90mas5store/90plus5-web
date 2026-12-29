import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NoticeRotator from '@/components/notices/NoticeRotator';

const notices = [
    { id: 'a', highlight: 'Envíos', text: 'A todo el país', href: '/ayuda#envios' },
    { id: 'b', highlight: '', text: 'Sin enlace', href: '' },
];
const isShown = (text: RegExp) => !screen.getByText(text).closest('li')!.className.includes('invisible');
const wait = (seconds: number) => act(() => { vi.advanceTimersByTime(seconds * 1000); });

describe('NoticeRotator', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it('muestra uno a la vez, da la vuelta y espera con el mouse encima', () => {
        render(<NoticeRotator notices={notices} secondsPerNotice={5} />);
        expect([isShown(/todo el país/), isShown(/Sin enlace/)]).toEqual([true, false]);
        wait(5);
        expect([isShown(/todo el país/), isShown(/Sin enlace/)]).toEqual([false, true]);
        wait(5);
        expect(isShown(/todo el país/)).toBe(true);

        fireEvent.mouseEnter(screen.getByRole('list'));
        wait(20);
        expect(isShown(/todo el país/)).toBe(true);
    });

    it('enlaza en la tienda y no en la vista previa', () => {
        const { rerender } = render(<NoticeRotator notices={notices} secondsPerNotice={5} />);
        expect(screen.getAllByRole('link')).toHaveLength(1);
        rerender(<NoticeRotator notices={notices} secondsPerNotice={5} isPreview />);
        expect(screen.queryByRole('link')).toBeNull();
    });
});
