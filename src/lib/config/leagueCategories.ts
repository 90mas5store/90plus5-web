/** Tipos de torneo que se siguen en Partidos. Aparte del directorio para que el admin no cargue las 220 ligas. */
export const LEAGUE_CATEGORIES = ['Ligas Principales', 'Copas Nacionales', 'Torneos Continentales', 'Selecciones & FIFA', 'Personalizados'] as const;

export type LeagueCategory = (typeof LEAGUE_CATEGORIES)[number];
