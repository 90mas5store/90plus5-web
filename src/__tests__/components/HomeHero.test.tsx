import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HomeHero from '@/components/home/HomeHero';
import { toLockerScene, type LockerShirt } from '@/lib/hero/lockerRoom';

const send = vi.hoisted(() => vi.fn());
vi.mock('@/components/analytics/AnalyticsTracker', () => ({ sendAnalyticsEvent: send }));

let report: (isIntersecting: boolean) => void = () => {};

beforeEach(() => {
    send.mockClear();
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            constructor(notify: (entries: Array<{ isIntersecting: boolean }>) => void) {
                report = (isIntersecting) => notify([{ isIntersecting }]);
            }
            observe() {}
            unobserve() {}
            disconnect() {}
        }
    );
});

const shirt: LockerShirt = { id: 'p1', team: 'Como', model: '1ra Equipación', image: '/recortes/a.png', href: '/producto/como' };
const scenes = [
    toLockerScene({ id: 'c', title: 'Champions', link_url: '/ligas/x' }, [shirt]),
    toLockerScene({ id: 'm', title: 'Messi', link_url: '/coleccion/y' }, []),
];

describe('medición del hero', () => {
    it('registra la colección vista una sola vez, y qué se tocó', () => {
        render(<HomeHero scenes={scenes} />);
        expect(send.mock.calls).toEqual([['hero_view', { collection: 'c', title: 'Champions' }]]);

        fireEvent.click(screen.getByRole('link', { name: 'Ver Como 1ra Equipación' }));
        expect(send).toHaveBeenLastCalledWith('hero_click', {
            collection: 'c', title: 'Champions', target: 'camisa', productId: 'p1', product: 'Como · 1ra Equipación',
        });

        fireEvent.click(screen.getByRole('button', { name: 'Messi' }));
        expect(send).toHaveBeenCalledWith('hero_click', { collection: 'm', title: 'Messi', target: 'pestana' });
        expect(send).toHaveBeenLastCalledWith('hero_view', { collection: 'm', title: 'Messi' });

        fireEvent.click(screen.getByRole('button', { name: 'Champions' }));
        expect(send.mock.calls.filter(([type]) => type === 'hero_view')).toHaveLength(2);
    });
});

it('avisa cuándo deja de estar donde flotan los botones', () => {
    render(<HomeHero scenes={scenes} />);
    const hero = screen.getByRole('region', { name: 'Colecciones' });
    expect(hero).toHaveAttribute('data-quiet-zone', 'on');
    report(false);
    expect(hero).toHaveAttribute('data-quiet-zone', 'off');
    report(true);
    expect(hero).toHaveAttribute('data-quiet-zone', 'on');
});
