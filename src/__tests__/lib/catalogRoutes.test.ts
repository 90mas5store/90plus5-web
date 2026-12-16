import { describe, it, expect } from 'vitest';
import {
    buildCatalogHref,
    parseCatalogPath,
    readCatalogParams,
    resolveCatalogUrl,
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

    it('interpreta rutas limpias y alias de query', () => {
        expect(parseCatalogPath('/camisetas/real-madrid')).toEqual({ equipo: 'real-madrid' });
        expect(parseCatalogPath('/producto/x')).toEqual({});
        expect(readCatalogParams(new URLSearchParams('team=barcelona&q=retro'))).toEqual({
            equipo: 'barcelona',
            query: 'retro',
        });
        expect(resolveCatalogUrl('/ligas/serie-a', new URLSearchParams('talla=L'))).toEqual({
            liga: 'serie-a',
            talla: 'L',
        });
    });
});
