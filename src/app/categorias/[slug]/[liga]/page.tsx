import { createLeagueInCategoryPage } from '@/app/catalogo/catalogPage';

// Liga dentro de su categoría: /categorias/futbol/premier-league (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;

const { generateMetadata, LeagueInCategoryPage } = createLeagueInCategoryPage();

export { generateMetadata };
export default LeagueInCategoryPage;
