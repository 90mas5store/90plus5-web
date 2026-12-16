import { createTeamInLeaguePage } from '@/app/catalogo/catalogPage';

// Equipo dentro de su liga: /ligas/premier-league/manchester-city (ver src/lib/seo/catalogRoutes.ts)
export const revalidate = 60;

const { generateMetadata, TeamInLeaguePage } = createTeamInLeaguePage();

export { generateMetadata };
export default TeamInLeaguePage;
