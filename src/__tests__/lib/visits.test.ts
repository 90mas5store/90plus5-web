import { describe, expect, it } from 'vitest';
import { buildVisitsReport, visitSource } from '@/lib/analytics/visits';
import { LINK_CHANNELS } from '@/lib/config/share';

const HOST = 'tienda.test';

describe('visitSource', () => {
    it('reconoce el canal por el enlace o por la etiqueta', () => {
        expect(visitSource('https://l.instagram.com', null, HOST)).toBe('Instagram');
        expect(visitSource(null, 'ig', HOST)).toBe('Instagram');
        expect(visitSource(null, null, HOST)).toBe('Directo o sin dato');
    });

    it.each(LINK_CHANNELS)('los enlaces del admin para $label se cuentan en su canal', ({ id, label }) => {
        expect(visitSource(null, id, HOST)).toBe(label);
    });

    it('nunca guarda tal cual un sitio o una etiqueta desconocidos', () => {
        expect(visitSource('https://correo.ejemplo.com', null, HOST)).toBe('Otros enlaces');
        expect(visitSource(null, 'juan-perez', HOST)).toBe('Otros enlaces');
    });
});

describe('buildVisitsReport', () => {
    const days = ['2030-01-01', '2030-01-02', '2030-01-03', '2030-01-04', '2030-01-05'];
    const rows = [
        { day: '2030-01-02', source: 'Google', visits: 1 },
        { day: '2030-01-03', source: 'Google', visits: 4 },
        { day: '2030-01-03', source: 'Instagram', visits: 6 },
        { day: '2030-01-05', source: 'Instagram', visits: 2 },
    ];

    it('suma por día y canal, y no inventa ceros antes del primer conteo', () => {
        const report = buildVisitsReport(rows, days, '2030-01-02');
        expect(report.total).toBe(13);
        expect(report.days.map(({ visits }) => visits)).toEqual([1, 10, 0, 2]);
        expect(report.sources).toEqual([
            { source: 'Instagram', visits: 8 },
            { source: 'Google', visits: 5 },
        ]);
    });

    it('el promedio deja fuera el primer día y hoy, que van a medias', () => {
        expect(buildVisitsReport(rows, days, '2030-01-02').dailyAverage).toBe(5);
        expect(buildVisitsReport(rows.slice(3), days, '2030-01-05').dailyAverage).toBeNull();
        expect(buildVisitsReport([], days, null)).toMatchObject({ total: 0, days: [], dailyAverage: null });
    });
});
