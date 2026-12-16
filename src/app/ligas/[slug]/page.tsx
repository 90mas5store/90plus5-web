import { createCatalogEntityPage } from '@/app/catalogo/catalogPage';

// Liga: URL limpia del catálogo (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;

const { generateMetadata, EntityPage } = createCatalogEntityPage('liga');

export { generateMetadata };
export default EntityPage;
