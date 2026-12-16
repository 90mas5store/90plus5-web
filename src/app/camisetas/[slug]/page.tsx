import { createCatalogEntityPage } from '@/app/catalogo/catalogPage';

// Equipo: URL limpia del catálogo (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;

const { generateMetadata, EntityPage } = createCatalogEntityPage('equipo');

export { generateMetadata };
export default EntityPage;
