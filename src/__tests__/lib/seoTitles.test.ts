import { describe, expect, it } from 'vitest';
import { SEO, SITE_CONFIG } from '@/lib/config/site';
import { fitTitle } from '@/lib/seo/buildMetadata';
import { buildCatalogHref, teamPathFor } from '@/lib/seo/catalogRoutes';
import { buildProductTitle } from '@/lib/seo/productCopy';

describe('títulos de Google', () => {
    it('lleva la marca solo si cabe', () => {
        expect(fitTitle('Camisa Local en Honduras')).toBe('Camisa Local en Honduras');
        const long = 'x'.repeat(SEO.titleMaxLength - SITE_CONFIG.name.length);
        expect(fitTitle(long)).toEqual({ absolute: long });
    });

    it('la ficha dice el país mientras no se corte', () => {
        expect(buildProductTitle('Camisa Local')).toBe(`Camisa Local ${SEO.geoSuffix}`);
        const long = 'Camisa de un equipo con un nombre larguísimo Visitante';
        expect(buildProductTitle(`${long} Femenina`)).toBe(`${long} Femenina`);
    });
});

describe('escuderías (equipo y liga a la vez)', () => {
    it('tienen una sola página', () => {
        expect(teamPathFor('aston-martin', 'aston-martin', 'formula1')).toBe('/categorias/formula1/aston-martin');
        expect(buildCatalogHref({ liga: 'aston-martin', equipo: 'aston-martin' })).toBe('/ligas/aston-martin');
        expect(teamPathFor('liverpool', 'premier-league', 'futbol')).toBe('/categorias/futbol/premier-league/liverpool');
    });
});
