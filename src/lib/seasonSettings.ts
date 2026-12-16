import { createAdminClient } from '@/lib/supabase/admin';
import {
    DEFAULT_SEASON_SETTINGS,
    defaultSeasonTitle,
    shortenSeason,
    type SeasonSettings,
} from '@/lib/config/seasonDefaults';

export { DEFAULT_SEASON_SETTINGS };
export type { SeasonSettings };

interface CacheEntry {
    data: SeasonSettings;
    timestamp: number;
}

let memoryCache: CacheEntry | null = null;
const CACHE_TTL_MS = 60 * 1000; // 1 minuto en memoria

export async function getSeasonSettings(): Promise<SeasonSettings> {
    const now = Date.now();
    if (memoryCache && now - memoryCache.timestamp < CACHE_TTL_MS) {
        return memoryCache.data;
    }

    try {
        const supabase = createAdminClient();
        const { data, error } = await supabase
            .from('store_settings')
            .select('*')
            .eq('key', 'current_season')
            .maybeSingle();

        if (error || !data?.value) {
            return DEFAULT_SEASON_SETTINGS;
        }

        const val = data.value as Record<string, unknown>;
        const season = typeof val.season === 'string' && val.season.trim() ? val.season.trim() : DEFAULT_SEASON_SETTINGS.season;
        const seasonShort = typeof val.seasonShort === 'string' && val.seasonShort.trim()
            ? val.seasonShort.trim()
            : shortenSeason(season);

        const settings: SeasonSettings = {
            season,
            seasonShort,
            badge: typeof val.badge === 'string' && val.badge.trim() ? val.badge.trim() : DEFAULT_SEASON_SETTINGS.badge,
            title: typeof val.title === 'string' && val.title.trim() ? val.title.trim() : defaultSeasonTitle(season),
            subtitle: typeof val.subtitle === 'string' && val.subtitle.trim() ? val.subtitle.trim() : DEFAULT_SEASON_SETTINGS.subtitle,
            buttonText: typeof val.buttonText === 'string' && val.buttonText.trim() ? val.buttonText.trim() : DEFAULT_SEASON_SETTINGS.buttonText,
        };

        memoryCache = { data: settings, timestamp: now };
        return settings;
    } catch (err) {
        console.error('[getSeasonSettings] Error fetching settings:', err);
        return DEFAULT_SEASON_SETTINGS;
    }
}

export function invalidateSeasonSettingsCache() {
    memoryCache = null;
}
