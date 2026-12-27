import { describe, it, expect } from 'vitest';
import legacySlugs from '@/lib/config/legacySlugs.json';
import {
    buildCatalogHref,
    entityMatches,
    entityUrlValue,
    leaguePathFor,
    normalizePathSlug,
    parseCatalogPath,
    readCatalogParams,
    resolveCatalogUrl,
    teamPathFor,
} from '@/lib/seo/catalogRoutes';

describe('slugs renombrados', () => {
    const resolve = (path: string, query = '') => buildCatalogHref(resolveCatalogUrl(path, new URLSearchParams(query)));

    it('lleva las URLs que Google conoce al slug vigente, sin perder filtros', () => {
        expect(resolve('/catalogo', 'equipo=all-nassr')).toBe('/camisetas/al-nassr');
        expect(resolve('/camisetas/internatzionale', 'talla=M')).toBe('/camisetas/inter-milan?talla=M');
        expect(resolve('/catalogo', 'equipo=CDOlimpa')).toBe('/camisetas/cdolimpia');
        expect(resolve('/ligas/saud-pro-league')).toBe('/ligas/saudi-pro-league');
        expect(resolve('/catalogo', 'categoria=retro')).toBe('/categorias/streetwear-retro');
    });

    it('no toca slugs vigentes ni crea cadenas de redirecciones', () => {
        expect(resolve('/camisetas/real-madrid')).toBe('/camisetas/real-madrid');
        for (const map of Object.values(legacySlugs)) {
            for (const target of Object.values(map)) expect(map).not.toHaveProperty(target);
        }
    });
});

describe('URLs limpias del catálogo (categoría → liga → equipo)', () => {
    it('construye la jerarquía natural categoria/liga/equipo sin query extra', () => {
        expect(buildCatalogHref({ categoria: 'Futbol' })).toBe('/categorias/futbol');
        expect(buildCatalogHref({ categoria: 'Futbol', liga: 'premier-league' })).toBe(
            '/categorias/futbol/premier-league'
        );
        expect(buildCatalogHref({ categoria: 'Futbol', liga: 'premier-league', equipo: 'liverpool' })).toBe(
            '/categorias/futbol/premier-league/liverpool'
        );
        expect(buildCatalogHref({ categoria: 'Futbol', liga: 'premier-league', equipo: 'Arsenal' })).toBe(
            '/categorias/futbol/premier-league/arsenal'
        );
        expect(buildCatalogHref({ categoria: 'Futbol', liga: 'LaLiga', equipo: 'FCBarcelona' })).toBe(
            '/categorias/futbol/laliga/fcbarcelona'
        );
        expect(buildCatalogHref({ categoria: 'Futbol', liga: 'Liga-Hondubet', equipo: 'CDOlimpia' })).toBe(
            '/categorias/futbol/liga-hondubet/cdolimpia'
        );
        expect(buildCatalogHref({})).toBe('/catalogo');
    });

    it('soporta fallbacks limpios cuando falta categoría o liga (nunca segmentos en blanco)', () => {
        expect(buildCatalogHref({ liga: 'premier-league' })).toBe('/ligas/premier-league');
        expect(buildCatalogHref({ liga: 'premier-league', equipo: 'liverpool' })).toBe(
            '/ligas/premier-league/liverpool'
        );
        expect(buildCatalogHref({ equipo: 'real-madrid' })).toBe('/camisetas/real-madrid');
        expect(buildCatalogHref({ marca: 'adidas' })).toBe('/marcas/adidas');
        expect(leaguePathFor('premier-league', null)).toBe('/ligas/premier-league');
        expect(leaguePathFor('premier-league', '')).toBe('/ligas/premier-league');
        expect(leaguePathFor('premier-league', 'Futbol')).toBe('/categorias/futbol/premier-league');
        expect(teamPathFor('seleccion-honduras', null, null)).toBe('/camisetas/seleccion-honduras');
        expect(teamPathFor('liverpool', 'premier-league', null)).toBe('/ligas/premier-league/liverpool');
        expect(teamPathFor('liverpool', 'premier-league', 'Futbol')).toBe(
            '/categorias/futbol/premier-league/liverpool'
        );
    });

    it('normaliza mayúsculas y slugs vacíos para todos los equipos (nunca UUID)', () => {
        const arsenal = { id: '2e8c6793-c8e3-454f-a53d-452d46466503', slug: 'Arsenal', name: 'Arsenal' };
        const oncloud = { id: 'e3e28ada-1b8a-4457-bf88-8089ad4bd6ec', slug: '', name: 'OnCloud' };
        const espana = { id: '321b4200-0969-4c1e-bc68-bb835436769d', slug: 'Espana', name: 'España' };

        expect(entityUrlValue(arsenal)).toBe('arsenal');
        expect(entityUrlValue(oncloud)).toBe('oncloud');
        expect(entityUrlValue(espana)).toBe('espana');

        expect(entityMatches(arsenal, 'arsenal')).toBe(true);
        expect(entityMatches(arsenal, 'Arsenal')).toBe(true);
        expect(entityMatches(arsenal, arsenal.id)).toBe(true);
        expect(entityMatches(oncloud, 'oncloud')).toBe(true);
        expect(entityMatches(arsenal, 'liverpool')).toBe(false);

        expect(normalizePathSlug('Futbol')).toBe('futbol');
        expect(normalizePathSlug('2e8c6793-c8e3-454f-a53d-452d46466503')).toBeNull();
    });

    it('conserva filtros secundarios en la query y deja UUIDs/búsquedas fuera de la ruta', () => {
        expect(
            buildCatalogHref({
                categoria: 'Futbol',
                liga: 'premier-league',
                equipo: 'arsenal',
                talla: 'M',
                orden: 'price_asc',
            })
        ).toBe('/categorias/futbol/premier-league/arsenal?talla=M&orden=price_asc');
        expect(buildCatalogHref({ liga: 'LaLiga', orden: 'relevance' })).toBe('/ligas/laliga');

        const uuid = '3d781df1-cc3b-4b7f-8135-9171128fae49';
        expect(buildCatalogHref({ equipo: uuid })).toBe(`/catalogo?equipo=${uuid}`);
        expect(buildCatalogHref({ query: 'manga larga' })).toBe('/catalogo?query=manga+larga');
    });

    it('interpreta rutas de 1, 2 y 3 niveles y promueve URLs viejas con query', () => {
        expect(parseCatalogPath('/categorias/futbol')).toEqual({ categoria: 'futbol' });
        expect(parseCatalogPath('/categorias/futbol/premier-league')).toEqual({
            categoria: 'futbol',
            liga: 'premier-league',
        });
        expect(parseCatalogPath('/categorias/futbol/premier-league/arsenal')).toEqual({
            categoria: 'futbol',
            liga: 'premier-league',
            equipo: 'arsenal',
        });
        expect(parseCatalogPath('/ligas/premier-league/manchester-city')).toEqual({
            liga: 'premier-league',
            equipo: 'manchester-city',
        });
        expect(parseCatalogPath('/camisetas/real-madrid')).toEqual({ equipo: 'real-madrid' });
        expect(parseCatalogPath('/camisetas/real-madrid/extra')).toEqual({});
        expect(parseCatalogPath('/producto/x')).toEqual({});

        // Promoción de URL vieja /ligas/premier-league/liverpool?categoria=Futbol → /categorias/futbol/premier-league/liverpool
        const legacy = resolveCatalogUrl(
            '/ligas/premier-league/liverpool',
            new URLSearchParams('categoria=Futbol')
        );
        expect(buildCatalogHref(legacy)).toBe('/categorias/futbol/premier-league/liverpool');

        expect(readCatalogParams(new URLSearchParams('team=barcelona&q=retro'))).toEqual({
            equipo: 'barcelona',
            query: 'retro',
        });
    });
});
