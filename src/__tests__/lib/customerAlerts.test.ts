// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { runCustomerAlerts } from '@/lib/alerts/runCustomerAlerts';
import type { CartItem } from '@/context/CartContext';
import type { SavedCartItem } from '@/lib/cart/savedCart';
import { renderStoreEmail } from '@/lib/communications/storeEmail';
import type { StoreEmail } from '@/lib/communications/sendStoreEmail';
import { ALERT_VARIABLES, type AlertKind, DAILY_ALERT_LIMIT, INITIAL_CUSTOMER_ALERTS, customerAlertsSchema, fillAlertVariables } from '@/lib/config/customerAlerts';
import { INITIAL_ORDER_POLICY } from '@/lib/config/orderPolicy';

type Row = Record<string, unknown>;

/** Base en memoria con lo que usa la tarea; notification_log respeta su clave única. */
function fakeDb(tables: Record<string, Row[]>) {
    const from = (table: string) => {
        const rows = (tables[table] ??= []);
        const filters: Array<(row: Row) => boolean> = [];
        let result: ((matched: Row[]) => Row[]) = (matched) => matched;
        const query: Record<string, unknown> = {};
        const add = (test: (row: Row) => boolean) => { filters.push(test); return query; };
        Object.assign(query, {
            select: () => query,
            order: (key: string, options?: { ascending: boolean }) => {
                rows.sort((a, b) => String(a[key]).localeCompare(String(b[key])) * (options?.ascending === false ? -1 : 1));
                return query;
            },
            limit: () => query,
            eq: (key: string, value: unknown) => add((row) => row[key] === value),
            is: (key: string, value: unknown) => add((row) => (row[key] ?? null) === value),
            in: (key: string, values: unknown[]) => add((row) => values.includes(row[key])),
            gte: (key: string, value: string) => add((row) => String(row[key]) >= value),
            lte: (key: string, value: string) => add((row) => String(row[key]) <= value),
            lt: (key: string, value: string) => add((row) => String(row[key]) < value),
            delete: () => { result = (matched) => { tables[table] = rows.filter((row) => !matched.includes(row)); return []; }; return query; },
            update: (patch: Row) => { result = (matched) => matched.map((row) => Object.assign(row, patch)); return query; },
            upsert: (incoming: Row[]) => {
                result = () => incoming.filter((row) => {
                    if (rows.some((old) => old.kind === row.kind && old.email === row.email && old.ref === row.ref)) return false;
                    rows.push(row);
                    return true;
                });
                return query;
            },
            then: (resolve: (value: unknown) => void) => resolve({ data: result(rows.filter((row) => filters.every((test) => test(row)))), error: null }),
        });
        return query;
    };
    return { from } as unknown as SupabaseClient;
}

// 3 de marzo: faltan 2 días para el cierre del 5
const NOW = new Date('2030-03-03T16:00:00Z');
const settings = customerAlertsSchema.parse(
    Object.fromEntries(Object.entries(INITIAL_CUSTOMER_ALERTS).map(([kind, alert]) => [kind, { ...alert, enabled: true }]))
);
const cart = (id: string, email: string, saved_at: string): Row => ({ id, email, saved_at, items: [{ product_id: 'p1' }], reminded_at: null });
const product = (id: string, created_at: string, slug: string | null = 'FCBarcelona'): Row => ({
    id, name: `Modelo ${id}`, slug: `modelo-${id}`, active: true, deleted_at: null, created_at, teams: { id: 't1', name: 'FC Barcelona', slug },
});

/** El catálogo de hoy: solo vuelve lo que está en `products`. */
const restoreCart = vi.fn(async (_db: SupabaseClient, saved: SavedCartItem[]) =>
    saved.filter(({ product_id }) => product_id === 'p1').map(() => ({ equipo: 'FC Barcelona', modelo: 'Modelo p1', talla: 'M', dorsalNumero: '10', dorsalNombre: 'ANA', precio: 1099, cantidad: 2, imagen: 'https://x.test/p1.jpg' }) as CartItem)
);
const productNames = (email: StoreEmail) => email.products?.map(({ name }) => name);

let sent: StoreEmail[];
let send: ReturnType<typeof vi.fn<(email: StoreEmail) => Promise<void>>>;
const run = (db: SupabaseClient, over = settings, now = NOW) => runCustomerAlerts({ db, settings: over, policy: INITIAL_ORDER_POLICY, send, restoreCart, now });

beforeEach(() => {
    vi.stubEnv('CUSTOMER_LINK_SECRET', 'clave');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    sent = [];
    send = vi.fn(async (email: StoreEmail) => { sent.push(email); });
});

describe('avisos automáticos', () => {
    it('empiezan apagados y así no envían nada', async () => {
        expect(Object.values(INITIAL_CUSTOMER_ALERTS).some(({ enabled }) => enabled)).toBe(false);
        const tables = { saved_carts: [cart('c1', 'ana@example.com', '2030-03-03T01:00:00Z'), cart('viejo', 'x@example.com', '2030-01-01T00:00:00Z')] };
        await run(fakeDb(tables), INITIAL_CUSTOMER_ALERTS);
        expect(send).not.toHaveBeenCalled();
        // Lo prometido en privacidad se cumple igual: los carritos viejos se borran
        expect(tables.saved_carts.map(({ id }) => id)).toEqual(['c1']);
    });

    it('recuerda el carrito una sola vez, con lo elegido y un enlace sin datos personales', async () => {
        const db = fakeDb({ saved_carts: [cart('c1', 'ana@example.com', '2030-03-03T01:00:00Z'), cart('c2', 'ana@example.com', '2030-03-02T01:00:00Z')], products: [product('p1', '2029-01-01T00:00:00Z')] });
        expect((await run(db)).sent.cart).toBe(1);
        expect((await run(db)).sent.cart).toBe(0);
        expect(sent[0].products).toEqual([{ name: 'FC Barcelona · Modelo p1', detail: 'Talla M · Dorsal 10 ANA · x2 · L 2,198', image: 'https://x.test/p1.jpg' }]);
        expect(sent[0].ctaUrl).toMatch(/\/carrito\/recuperar\?t=[\w-]+$/);
        expect(sent[0].unsubscribable).toBe(true);
    });

    it('no molesta a quien ya compró, se dio de baja o recién guardó el carrito', async () => {
        const db = fakeDb({
            products: [product('p1', '2029-01-01T00:00:00Z')],
            saved_carts: [cart('a', 'compro@example.com', '2030-03-02T01:00:00Z'), cart('b', 'baja@example.com', '2030-03-02T01:00:00Z'), cart('c', 'ahora@example.com', '2030-03-03T15:00:00Z')],
            orders: [{ customer_email: 'Compro@Example.com', created_at: '2030-03-02T02:00:00Z' }],
            email_unsubscribes: [{ email: 'baja@example.com', unsubscribed_at: '2030-03-02T05:00:00Z' }],
        });
        expect((await run(db)).sent.cart).toBe(0);
    });

    it('avisa del cierre una vez por fecha y solo cerca del día', async () => {
        const db = fakeDb({ customer_subscriptions: [{ email: 'ana@example.com', topic: 'closing', confirmed_at: '2030-01-01T00:00:00Z' }] });
        expect((await run(db, settings, new Date('2030-03-01T16:00:00Z'))).sent.closing).toBe(0);
        expect((await run(db)).sent.closing).toBe(1);
        expect((await run(db, settings, new Date('2030-03-04T16:00:00Z'))).sent.closing).toBe(0);
        expect((await run(db, settings, new Date('2030-03-05T16:00:00Z'))).sent.closing).toBe(0);
        expect(sent[0].subject).toBe('Ya casi pitan: pedidos hasta el 5 de Marzo');
    });

    it('el cierre lleva las camisas escogidas en su orden, o las nuevas de equipos distintos', async () => {
        const of = (id: string, team: string, day: string) => ({ ...product(id, `2030-01-${day}T00:00:00Z`), teams: { name: team } });
        const tables = () => ({
            customer_subscriptions: [{ email: 'ana@example.com', topic: 'closing', confirmed_at: '2030-01-01T00:00:00Z' }],
            products: [of('a1', 'A', '09'), of('a2', 'A', '08'), of('b1', 'B', '07'), of('c1', 'C', '06'), { ...of('baja', 'D', '10'), active: false }],
        });
        await run(fakeDb(tables()));
        expect(productNames(sent[0])).toEqual(['A · Modelo a1', 'B · Modelo b1', 'C · Modelo c1']);

        const choose = (productIds: string[]) => ({ ...settings, closing: { ...settings.closing, productIds } });
        await run(fakeDb(tables()), choose(['c1', 'baja', 'a2']));
        expect(productNames(sent[1])).toEqual(['C · Modelo c1', 'A · Modelo a2']);
        // Si ninguna de las escogidas se vende ya, vuelve a automático
        await run(fakeDb(tables()), choose(['baja']));
        expect(productNames(sent[2])).toHaveLength(3);
    });

    it('junta los modelos nuevos del equipo aunque su identificador tenga mayúsculas', async () => {
        const tables = {
            customer_subscriptions: [{ email: 'ana@example.com', topic: 'team', team_slug: 'fcbarcelona', confirmed_at: '2030-03-01T00:00:00Z' }],
            products: [product('nuevo', '2030-03-02T00:00:00Z'), product('otro', '2030-03-02T01:00:00Z'), product('previo', '2030-02-27T00:00:00Z')],
        };
        const db = fakeDb(tables);
        expect((await run(db)).sent.team).toBe(1);
        expect(sent[0].subject).toBe('¡Ya cayó lo nuevo de FC Barcelona!');
        expect(productNames(sent[0])?.sort()).toEqual(['FC Barcelona · Modelo nuevo', 'FC Barcelona · Modelo otro']);
        expect(sent[0].ctaUrl).toMatch(/\/camisetas\/fcbarcelona$/);

        // Mañana solo cuenta lo que no se avisó
        tables.products.push(product('manana', '2030-03-03T20:00:00Z'));
        await run(db, settings, new Date('2030-03-04T16:00:00Z'));
        expect(productNames(sent[1])).toEqual(['FC Barcelona · Modelo manana']);
        expect(sent[1].ctaUrl).toMatch(/\/producto\/modelo-manana$/);
    });

    it('dos tareas a la vez envían un solo correo', async () => {
        const db = fakeDb({ customer_subscriptions: [{ email: 'ana@example.com', topic: 'closing', confirmed_at: '2030-01-01T00:00:00Z' }] });
        await Promise.all([run(db), run(db)]);
        expect(send).toHaveBeenCalledTimes(1);
    });

    it('si el correo falla, lo intenta en la siguiente vuelta', async () => {
        const db = fakeDb({ customer_subscriptions: [{ email: 'ana@example.com', topic: 'closing', confirmed_at: '2030-01-01T00:00:00Z' }] });
        send.mockRejectedValueOnce(new Error('sin servicio'));
        expect(await run(db)).toMatchObject({ failed: 1, sent: { closing: 0 } });
        expect((await run(db)).sent.closing).toBe(1);
    });

    it('respeta el tope diario y deja el resto para después', async () => {
        const db = fakeDb({
            customer_subscriptions: Array.from({ length: DAILY_ALERT_LIMIT + 5 }, (_, i) => ({ email: `c${i}@example.com`, topic: 'closing', confirmed_at: '2030-01-01T00:00:00Z' })),
        });
        expect(await run(db)).toMatchObject({ limited: true, sent: { closing: DAILY_ALERT_LIMIT } });
        expect((await run(db)).sent.closing).toBe(5);
    });

    it('pedirlo de nuevo después de la baja vuelve a activarlo', async () => {
        const db = fakeDb({
            customer_subscriptions: [{ email: 'ana@example.com', topic: 'closing', confirmed_at: '2030-02-20T00:00:00Z' }],
            email_unsubscribes: [{ email: 'ana@example.com', unsubscribed_at: '2030-02-10T00:00:00Z' }],
        });
        expect((await run(db)).sent.closing).toBe(1);
    });

    it('no recuerda un carrito donde ya nada se vende', async () => {
        const db = fakeDb({ saved_carts: [{ ...cart('c1', 'ana@example.com', '2030-03-03T01:00:00Z'), items: [{ product_id: 'agotado' }] }] });
        expect((await run(db)).sent.cart).toBe(0);
    });

    it('el correo muestra los productos con foto, sin dejar pasar código', () => {
        const products = [{ name: '<b>Uno</b>', image: 'https://x.test/1.jpg', path: '/producto/uno' }, { name: 'Dos', image: 'javascript:alert(1)' }, ...Array.from({ length: 6 }, (_, i) => ({ name: `Más ${i}` }))];
        const { html, text } = renderStoreEmail({ subject: 'a', heading: 'b', body: 'c', ctaLabel: 'd', ctaUrl: '/', footerNote: 'e', products }, null);
        expect(html).toContain('src="https://x.test/1.jpg"');
        expect(html).toMatch(/href="https?:\/\/[^"]+\/producto\/uno"/);
        expect(html).toContain('&lt;b&gt;Uno');
        expect(html).not.toContain('javascript:');
        expect(html).toContain('Y 2 más en la tienda.');
        expect(text).toContain('• Dos');
    });

    it('ningún texto inicial deja una variable sin completar ni afirma que algo es oficial', () => {
        for (const [kind, alert] of Object.entries(INITIAL_CUSTOMER_ALERTS)) {
            const text = [alert.subject, alert.heading, alert.body, alert.cta].join(' ');
            for (const variable of text.match(/\{\{\w+\}\}/g) ?? []) expect(ALERT_VARIABLES[kind as AlertKind]).toContain(variable);
            expect(text).not.toMatch(/oficial|original|auténtic|réplica|20\d\d/i);
        }
    });

    it('completa las variables y deja las que no conoce', () => {
        expect(fillAlertVariables('{{ Cierre }} {{x}} {{cierre}}', { cierre: '$& 5' })).toBe('$& 5 {{x}} $& 5');
    });
});
