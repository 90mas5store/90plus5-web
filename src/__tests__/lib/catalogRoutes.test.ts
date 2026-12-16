import { describe, it, expect } from 'vitest';
import {
    buildCatalogHref,
    entityMatches,
    entityUrlValue,
    parseCatalogPath,
    readCatalogParams,
    resolveCatalogUrl,
    teamPathFor,
} from '@/lib/seo/catalogRoutes';

describe('URLs limpias del catálogo', () => {
    it('pone el filtro principal en la ruta', () => {
        expect(buildCatalogHref({ equipo: 'real-madrid' })).toBe('/camisetas/real-madrid');
        expect(buildCatalogHref({ liga: 'premier-league' })).toBe('/ligas/premier-league');
        expect(buildCatalogHref({ categoria: 'tenis' })).toBe('/categorias/tenis');
        expect(buildCatalogHref({ marca: 'adidas' })).toBe('/marcas/adidas');
        expect(buildCatalogHref({})).toBe('/catalogo');
    });

    it('equipo tiene prioridad y el resto queda como query', () => {
        expect(buildCatalogHref({ equipo: 'real-madrid', categoria: 'futbol', talla: 'M', orden: 'price_asc' })).toBe(
            '/camisetas/real-madrid?categoria=futbol&talla=M&orden=price_asc'
        );
        expect(buildCatalogHref({ liga: 'la-liga', orden: 'relevance' })).toBe('/ligas/la-liga');
    });

    it('UUIDs y textos libres no van en la ruta', () => {
        const uuid = '3d781df1-cc3b-4b7f-8135-9171128fae49';
        expect(buildCatalogHref({ equipo: uuid })).toBe(`/catalogo?equipo=${uuid}`);
        expect(buildCatalogHref({ query: 'manga larga' })).toBe('/catalogo?query=manga+larga');
    });

    it('los equipos se escriben en la URL por slug (no por id) y dentro de su liga si la tienen', () => {
        const liverpool = { id: '067d0186-17de-497d-9532-c90ad1e0effb', slug: 'liverpool' };
        expect(entityUrlValue(liverpool)).toBe('liverpool');
        expect(entityUrlValue({ id: liverpool.id, slug: null })).toBe(liverpool.id);
        expect(entityMatches(liverpool, 'liverpool')).toBe(true);
        expect(entityMatches(liverpool, liverpool.id)).toBe(true);
        expect(entityMatches(liverpool, 'arsenal')).toBe(false);
        // Desde /ligas/premier-league: el equipo vive dentro de la liga, sin query extra
        expect(buildCatalogHref({ liga: 'premier-league', equipo: entityUrlValue(liverpool) })).toBe(
            '/ligas/premier-league/liverpool'
        );
        // Sin liga: /camisetas/{equipo} (nunca un segmento en blanco)
        expect(teamPathFor('seleccion-honduras', null)).toBe('/camisetas/seleccion-honduras');
        expect(teamPathFor('seleccion-honduras', '')).toBe('/camisetas/seleccion-honduras');
        expect(teamPathFor('manchester-city', 'premier-league')).toBe('/ligas/premier-league/manchester-city');
    });

    it('interpreta rutas limpias (incluyendo /ligas/{liga}/{equipo}) y alias de query', () => {
        expect(parseCatalogPath('/camisetas/real-madrid')).toEqual({ equipo: 'real-madrid' });
        expect(parseCatalogPath('/ligas/premier-league/manchester-city')).toEqual({
            liga: 'premier-league',
            equipo: 'manchester-city',
        });
        expect(parseCatalogPath('/camisetas/real-madrid/extra')).toEqual({});
        expect(parseCatalogPath('/producto/x')).toEqual({});
        expect(readCatalogParams(new URLSearchParams('team=barcelona&q=retro'))).toEqual({
            equipo: 'barcelona',
            query: 'retro',
        });
        expect(resolveCatalogUrl('/ligas/serie-a', new URLSearchParams('talla=L'))).toEqual({
            liga: 'serie-a',
            talla: 'L',
        });
        expect(resolveCatalogUrl('/ligas/premier-league/manchester-city', new URLSearchParams('talla=M'))).toEqual({
            liga: 'premier-league',
            equipo: 'manchester-city',
            talla: 'M',
        });
    });
});
