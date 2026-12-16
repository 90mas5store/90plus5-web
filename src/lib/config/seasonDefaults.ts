/**
 * Valores por defecto de la "temporada actual" (compartidos por servidor y cliente).
 *
 * Regla: el código NO contiene años. La temporada real (p. ej. la que se muestra en el menú)
 * se configura desde el admin (store_settings → current_season). Mientras no exista,
 * se usan textos perennes sin año.
 */
export interface SeasonSettings {
    season: string;
    seasonShort: string;
    badge: string;
    title: string;
    subtitle: string;
    buttonText: string;
}

export const DEFAULT_SEASON_SETTINGS: SeasonSettings = {
    season: '',
    seasonShort: '',
    badge: 'NOVEDADES',
    title: 'Colección Oficial',
    subtitle: 'Versión Jugador y Aficionado bajo pedido con personalización oficial.',
    buttonText: 'Explorar Catálogo',
};

/** Título por defecto según haya o no temporada configurada en el admin. */
export function defaultSeasonTitle(season: string): string {
    return season ? `Equipaciones ${season}` : DEFAULT_SEASON_SETTINGS.title;
}

/** "2026/27" → "26/27" (deriva la versión corta de lo que ponga el admin). */
export function shortenSeason(season: string): string {
    return season.replace(/^20(\d{2})[/\-_](\d{2})$/, '$1/$2');
}
