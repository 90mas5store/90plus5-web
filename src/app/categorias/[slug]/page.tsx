import { createCatalogEntityPage } from '@/app/catalogo/catalogPage';

// Categoría: URL limpia del catálogo (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;

const { generateMetadata, EntityPage } = createCatalogEntityPage('categoria');

export { generateMetadata };
export default EntityPage;
