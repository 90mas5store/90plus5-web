import type { Metadata } from 'next';
import {
    CatalogPageView,
    buildGeneralCatalogMetadata,
    readCatalogValues,
    type RawSearchParams,
} from './catalogPage';

// ⚡ ISR & Edge Caching: revalidación en segundo plano y on-demand desde /admin
export const revalidate = 60;
// Desde Next 15 las consultas no se guardan solas: sin esto, cada visita consultaría toda la base de datos
export const fetchCache = 'default-cache';

type Props = { searchParams: RawSearchParams };

/**
 * Catálogo general, búsquedas y combinaciones de filtros sin ruta propia.
 * Los filtros principales con slug (equipo, liga, categoría, marca) se redirigen
 * con 301 a su URL limpia desde el middleware.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    return buildGeneralCatalogMetadata(await readCatalogValues(searchParams));
}

export default async function CatalogoPage({ searchParams }: Props) {
    const values = await readCatalogValues(searchParams);
    return <CatalogPageView values={values} />;
}
