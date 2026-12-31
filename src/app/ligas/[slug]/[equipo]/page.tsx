import { createTeamInLeaguePage } from '@/app/catalogo/catalogPage';

// Equipo dentro de su liga: /ligas/premier-league/manchester-city (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;
// Desde Next 15 las consultas no se guardan solas: sin esto, cada visita consultaría toda la base de datos
export const fetchCache = 'default-cache';

const { generateMetadata, TeamInLeaguePage } = createTeamInLeaguePage();

export { generateMetadata };
export default TeamInLeaguePage;
