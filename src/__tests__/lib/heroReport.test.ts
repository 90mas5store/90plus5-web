import { expect, it } from 'vitest';
import type { HeroEventDetails } from '@/lib/analytics/hero';
import { buildHeroReport, type HeroEvent } from '@/lib/analytics/heroReport';

const event = (event_type: string, session_id: string, metadata: Partial<HeroEventDetails> = {}): HeroEvent => ({ event_type, session_id, metadata });
const champions = { collection: 'c', title: 'Champions' };
const messi = { collection: 'm', title: 'Messi' };
const shirt = { target: 'camisa', productId: 'p1', product: 'Como · 1ra' } as const;

it('cuenta visitas distintas por colección y pone primero la que más se toca', () => {
    const { collections } = buildHeroReport([
        event('hero_view', 'a', champions),
        event('hero_view', 'a', champions),
        event('hero_view', 'b', champions),
        event('hero_view', 'a', messi),
        event('hero_click', 'a', { ...messi, target: 'pestana' }),
        event('hero_click', 'a', { ...messi, target: 'boton' }),
    ]);
    expect(collections).toEqual([
        { id: 'm', title: 'Messi', views: 1, chosen: 1, shirts: 0, button: 1, carts: 0 },
        { id: 'c', title: 'Champions', views: 2, chosen: 0, shirts: 0, button: 0, carts: 0 },
    ]);
});

it('solo atribuye los carritos que vinieron después de tocar, y a la camisa solo si es la misma', () => {
    const { collections, shirts } = buildHeroReport([
        event('add_to_cart', 'antes', { productId: 'p1' }),
        event('hero_click', 'antes', { ...champions, ...shirt }),
        event('hero_click', 'misma', { ...champions, ...shirt }),
        event('add_to_cart', 'misma', { productId: 'p1' }),
        event('hero_click', 'otra', { ...champions, ...shirt }),
        event('add_to_cart', 'otra', { productId: 'p2' }),
    ]);
    expect(collections[0]).toMatchObject({ shirts: 3, carts: 2 });
    expect(shirts).toEqual([{ id: 'p1', name: 'Como · 1ra', clicks: 3, carts: 1 }]);
});
