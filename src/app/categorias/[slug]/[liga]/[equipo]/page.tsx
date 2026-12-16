import { createTeamInCategoryLeaguePage } from '@/app/catalogo/catalogPage';

// Equipo dentro de su categoría y liga: /categorias/futbol/premier-league/liverpool
export const revalidate = 60;

const { generateMetadata, TeamInCategoryLeaguePage } = createTeamInCategoryLeaguePage();

export { generateMetadata };
export default TeamInCategoryLeaguePage;
