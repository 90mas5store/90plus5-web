import { createAdminClient } from '@/lib/supabase/admin';
import { DEFAULT_MARQUEE_SETTINGS, marqueeSettingsSchema, type MarqueeBarSettings } from '@/lib/config/marquee';

export const MARQUEE_KEY = 'marquee_bar_config';
const CACHE_TTL_MS = 60 * 1000;

let cache: { data: MarqueeBarSettings; savedAt: number } | null = null;

/** Marquesina vigente. Si no hay nada guardado, o no se puede leer, usa los avisos recomendados. */
export async function getMarqueeSettings(): Promise<MarqueeBarSettings> {
    if (cache && Date.now() - cache.savedAt < CACHE_TTL_MS) return cache.data;
    try {
        const { data, error } = await createAdminClient().from('store_settings').select('value').eq('key', MARQUEE_KEY).maybeSingle();
        if (error || !data?.value) return DEFAULT_MARQUEE_SETTINGS;
        const settings = marqueeSettingsSchema.parse(data.value);
        cache = { data: settings, savedAt: Date.now() };
        return settings;
    } catch (error) {
        console.error('[getMarqueeSettings]', error);
        return DEFAULT_MARQUEE_SETTINGS;
    }
}

export function invalidateMarqueeSettingsCache() {
    cache = null;
}
