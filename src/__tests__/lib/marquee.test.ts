import { describe, expect, it } from 'vitest';
import { DEFAULT_MARQUEE_SETTINGS, buildNotices, marqueeSettingsSchema } from '@/lib/config/marquee';
import { INITIAL_ORDER_POLICY } from '@/lib/config/orderPolicy';

const policy = { ...INITIAL_ORDER_POLICY, cutoffDays: [5, 15, 25] };
// Mediodía en Honduras
const on = (date: string) => new Date(`${date}T18:00:00Z`);
const first = (date: string, settings = DEFAULT_MARQUEE_SETTINGS) => {
    const [{ highlight, text }] = buildNotices(settings, policy, on(date));
    return `${highlight}: ${text}`;
};

describe('avisos de la marquesina', () => {
    it('lejos del cierre muestra la fecha y el plazo vigentes', () => {
        expect(first('2030-01-06')).toBe('Próximo cierre: 15 de Enero · Llega a Honduras en 3 a 5 semanas');
    });

    it('cerca del cierre cuenta los días, también entre meses', () => {
        expect(first('2030-01-09')).toMatch(/^Próximo cierre/);
        expect(first('2030-01-10')).toBe('Quedan 5 días para pedir: cerramos el 15 de Enero');
        expect(first('2030-01-14')).toBe('Queda 1 día para pedir: cerramos el 15 de Enero');
        expect(first('2030-01-15')).toBe('Último día para pedir: cerramos hoy');
        expect(first('2030-01-31')).toBe('Quedan 5 días para pedir: cerramos el 5 de Febrero');
    });

    it('usa el día de Honduras, no el de Londres', () => {
        const [notice] = buildNotices(DEFAULT_MARQUEE_SETTINGS, policy, new Date('2030-01-16T03:00:00Z'));
        expect(notice.highlight).toBe('Último día para pedir');
    });

    it('con 0 días no hay cuenta regresiva, y los pausados no salen', () => {
        expect(first('2030-01-14', { ...DEFAULT_MARQUEE_SETTINGS, countdownDays: 0 })).toMatch(/^Próximo cierre/);
        const items = DEFAULT_MARQUEE_SETTINGS.items.map((item, index) => ({ ...item, active: index === 1 }));
        expect(buildNotices({ ...DEFAULT_MARQUEE_SETTINGS, items }, policy, on('2030-01-14')).map(({ id }) => id)).toEqual(['deposit']);
    });

    it('llena las variables también en el destacado', () => {
        const [, deposit] = buildNotices(DEFAULT_MARQUEE_SETTINGS, { ...policy, depositPercent: 40 }, on('2030-01-06'));
        expect(deposit.highlight).toBe('Encargala con el 40%');
    });

    it('acepta lo que ya estaba guardado con el formato anterior', () => {
        const old = { enabled: true, speedSeconds: 35, autoCalculateCutoff: true, items: [{ id: 'a', highlight: 'Envíos', text: 'A todo el país', active: true }] };
        expect(marqueeSettingsSchema.parse(old)).toEqual({
            enabled: true, secondsPerNotice: 5, countdownDays: 5,
            items: [{ id: 'a', highlight: 'Envíos', text: 'A todo el país', href: '', active: true }],
        });
    });

    it('solo permite enlaces de la propia tienda', () => {
        const withHref = (href: string) => marqueeSettingsSchema.safeParse({ items: [{ id: 'a', text: 'x', href }] }).success;
        expect(['/catalogo', '/ayuda#envios', ''].map(withHref)).toEqual([true, true, true]);
        expect(['https://otro.com', '//otro.com', 'javascript:alert(1)'].map(withHref)).toEqual([false, false, false]);
    });
});
