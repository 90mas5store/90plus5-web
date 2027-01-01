import { createLeagueInCategoryPage } from '@/app/catalogo/catalogPage';

// Liga dentro de su categoría: /categorias/futbol/premier-league (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;
// Desde Next 15 las consultas no se guardan solas: sin esto, cada visita consultaría toda la base de datos
export const fetchCache = 'default-cache';

const { generateMetadata, LeagueInCategoryPage } = createLeagueInCategoryPage();

export { generateMetadata };
export default LeagueInCategoryPage;
