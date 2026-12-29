import { isAutomatedAnalyticsEvent } from './exclusion';
import type { HeroEventDetails, HeroTarget } from './hero';

export const HERO_REPORT_EVENTS = ['hero_view', 'hero_click', 'add_to_cart'] as const;
const SHIRTS_SHOWN = 10;

/** Cada número cuenta visitas distintas, no clics. */
export interface HeroCollectionRow {
    id: string;
    title: string;
    views: number;
    /** La eligieron en las pestañas. */
    chosen: number;
    shirts: number;
    button: number;
    /** Agregaron algo al carrito después de tocarla. */
    carts: number;
}

export interface HeroShirtRow {
    id: string;
    name: string;
    clicks: number;
    /** Agregaron esa misma camisa. */
    carts: number;
}

export interface HeroReport {
    collections: HeroCollectionRow[];
    shirts: HeroShirtRow[];
}

export type HeroEvent = Parameters<typeof isAutomatedAnalyticsEvent>[0] & {
    event_type: string;
    session_id: string | null;
    metadata?: Partial<HeroEventDetails> | null;
};

const newCollection = () => ({
    title: '',
    views: new Set<string>(),
    pestana: new Set<string>(),
    camisa: new Set<string>(),
    boton: new Set<string>(),
    carts: new Set<string>(),
});
const newShirt = () => ({ name: '', clicks: new Set<string>(), carts: new Set<string>() });

function readOrAdd<T>(map: Map<string, T>, key: string, create: () => T): T {
    const value = map.get(key) ?? create();
    map.set(key, value);
    return value;
}

const TARGETS: readonly HeroTarget[] = ['pestana', 'camisa', 'boton'];

/** Qué colección y qué camisa del hero atraen. Espera los eventos en orden de fecha. */
export function buildHeroReport(events: HeroEvent[]): HeroReport {
    const collections = new Map<string, ReturnType<typeof newCollection>>();
    const shirts = new Map<string, ReturnType<typeof newShirt>>();

    for (const event of events) {
        const session = event.session_id;
        const { collection: id, title, target, productId, product } = event.metadata ?? {};
        if (!session || isAutomatedAnalyticsEvent(event)) continue;

        if (event.event_type === 'add_to_cart') {
            collections.forEach((row) => {
                if (row.camisa.has(session) || row.boton.has(session)) row.carts.add(session);
            });
            const shirt = productId ? shirts.get(productId) : undefined;
            if (shirt?.clicks.has(session)) shirt.carts.add(session);
            continue;
        }
        if (!id) continue;

        const row = readOrAdd(collections, id, newCollection);
        // Si le cambiaron el título, queda el más nuevo
        row.title = title || row.title;
        if (event.event_type === 'hero_view') row.views.add(session);
        if (event.event_type !== 'hero_click' || !target || !TARGETS.includes(target)) continue;
        row[target].add(session);
        if (target !== 'camisa' || !productId) continue;
        const shirt = readOrAdd(shirts, productId, newShirt);
        shirt.name = product || shirt.name;
        shirt.clicks.add(session);
    }

    return {
        collections: Array.from(collections, ([id, row]) => ({
            id,
            title: row.title,
            views: row.views.size,
            chosen: row.pestana.size,
            shirts: row.camisa.size,
            button: row.boton.size,
            carts: row.carts.size,
        })).sort((a, b) => b.shirts + b.button - (a.shirts + a.button) || b.views - a.views),
        shirts: Array.from(shirts, ([id, { name, clicks, carts }]) => ({ id, name, clicks: clicks.size, carts: carts.size }))
            .sort((a, b) => b.clicks - a.clicks)
            .slice(0, SHIRTS_SHOWN),
    };
}
