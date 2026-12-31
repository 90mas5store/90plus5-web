import { createTeamInCategoryLeaguePage } from '@/app/catalogo/catalogPage';

// Equipo dentro de su categoría y liga: /categorias/futbol/premier-league/liverpool
export const revalidate = 60;
// Desde Next 15 las consultas no se guardan solas: sin esto, cada visita consultaría toda la base de datos
export const fetchCache = 'default-cache';

const { generateMetadata, TeamInCategoryLeaguePage } = createTeamInCategoryLeaguePage();

export { generateMetadata };
export default TeamInCategoryLeaguePage;
