import { createAdminClient } from '@/lib/supabase/admin';

export interface StyleCardConfig {
    id: string;
    title: string;
    subtitle: string;
    href: string;
    buttonText: string;
}

export interface HomeStylesSettings {
    enabled: boolean;
    title: string;
    subtitle: string;
    card1: StyleCardConfig;
    card2: StyleCardConfig;
    card3: StyleCardConfig;
}

export const DEFAULT_HOME_STYLES_SETTINGS: HomeStylesSettings = {
    enabled: true,
    title: '¿Qué versión te conviene?',
    subtitle: 'Cambian el corte, la tela y el escudo. Elige según cómo la vas a usar.',
    card1: {
        id: 'jugador',
        title: 'Versión Jugador',
        subtitle: 'Corte ajustado al cuerpo, tela ligera y escudos termosellados. Para quien la quiere ceñida, como se usa en la cancha.',
        href: '/catalogo?version=jugador',
        buttonText: 'Ver Versión Jugador',
    },
    card2: {
        id: 'retro',
        title: 'Streetwear & Retro',
        subtitle: 'Camisetas de temporadas pasadas y modelos urbanos. Para quien busca un equipo de otra época o ropa de diario.',
        href: '/categorias/streetwear-retro',
        buttonText: 'Ver Retro',
    },
    card3: {
        id: 'aficionado',
        title: 'Versión Aficionado',
        subtitle: 'Corte recto más cómodo y escudos bordados. Para usarla en el estadio o todos los días.',
        href: '/catalogo?version=aficionado',
        buttonText: 'Ver Versión Aficionado',
    },
};

interface CacheEntry {
    data: HomeStylesSettings;
    timestamp: number;
}

let memoryCache: CacheEntry | null = null;
const CACHE_TTL_MS = 60 * 1000;

export async function getHomeStylesSettings(): Promise<HomeStylesSettings> {
    const now = Date.now();
    if (memoryCache && now - memoryCache.timestamp < CACHE_TTL_MS) {
        return memoryCache.data;
    }

    try {
        const supabase = createAdminClient();
        const { data, error } = await supabase
            .from('store_settings')
            .select('*')
            .eq('key', 'home_styles_bento_config')
            .maybeSingle();

        if (error || !data?.value) {
            return DEFAULT_HOME_STYLES_SETTINGS;
        }

        const val = data.value as Partial<HomeStylesSettings>;

        const settings: HomeStylesSettings = {
            enabled: typeof val.enabled === 'boolean' ? val.enabled : DEFAULT_HOME_STYLES_SETTINGS.enabled,
            title: val.title || DEFAULT_HOME_STYLES_SETTINGS.title,
            subtitle: val.subtitle || DEFAULT_HOME_STYLES_SETTINGS.subtitle,
            card1: {
                ...DEFAULT_HOME_STYLES_SETTINGS.card1,
                ...(val.card1 || {}),
            },
            card2: {
                ...DEFAULT_HOME_STYLES_SETTINGS.card2,
                ...(val.card2 || {}),
            },
            card3: {
                ...DEFAULT_HOME_STYLES_SETTINGS.card3,
                ...(val.card3 || {}),
            },
        };

        memoryCache = { data: settings, timestamp: now };
        return settings;
    } catch (err) {
        console.error('[getHomeStylesSettings] Error fetching settings:', err);
        return DEFAULT_HOME_STYLES_SETTINGS;
    }
}

export function invalidateHomeStylesSettingsCache() {
    memoryCache = null;
}
