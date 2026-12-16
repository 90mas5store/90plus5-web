import { createCatalogEntityPage } from '@/app/catalogo/catalogPage';

// Marca: URL limpia del catálogo (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;

const { generateMetadata, EntityPage } = createCatalogEntityPage('marca');

export { generateMetadata };
export default EntityPage;
