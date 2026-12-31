import { createCatalogEntityPage } from '@/app/catalogo/catalogPage';

// Equipo: URL limpia del catálogo (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;
// Desde Next 15 las consultas no se guardan solas: sin esto, cada visita consultaría toda la base de datos
export const fetchCache = 'default-cache';

const { generateMetadata, EntityPage } = createCatalogEntityPage('equipo');

export { generateMetadata };
export default EntityPage;
