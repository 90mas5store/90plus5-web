'use client';

import { useState, useEffect } from 'react';
import { DEFAULT_SEASON_SETTINGS, type SeasonSettings } from '@/lib/config/seasonDefaults';

export type SeasonSettingsState = SeasonSettings;

// Caché en memoria para evitar fetches repetidos durante navegación SPA
let globalSeasonCache: SeasonSettingsState | null = null;

/**
 * Temporada actual configurada en el admin. Sin años en el código: mientras no
 * llega la respuesta (o si falla), se usan los textos perennes por defecto.
 */
export function useSeasonSettings() {
    // Si ya hay caché, el estado inicial la usa directamente (sin setState en el efecto)
    const [settings, setSettings] = useState<SeasonSettingsState>(
        () => globalSeasonCache || DEFAULT_SEASON_SETTINGS
    );

    useEffect(() => {
        if (globalSeasonCache) return;

        let isMounted = true;
        fetch('/api/season')
            .then((res) => {
                if (!res.ok) throw new Error('Failed to fetch season');
                return res.json();
            })
            .then((data: Partial<SeasonSettingsState>) => {
                if (!isMounted) return;
                const newSettings: SeasonSettingsState = {
                    season: data.season || DEFAULT_SEASON_SETTINGS.season,
                    seasonShort: data.seasonShort || DEFAULT_SEASON_SETTINGS.seasonShort,
                    badge: data.badge || DEFAULT_SEASON_SETTINGS.badge,
                    title: data.title || DEFAULT_SEASON_SETTINGS.title,
                    subtitle: data.subtitle || DEFAULT_SEASON_SETTINGS.subtitle,
                    buttonText: data.buttonText || DEFAULT_SEASON_SETTINGS.buttonText,
                };
                globalSeasonCache = newSettings;
                setSettings(newSettings);
            })
            .catch(() => {
                // Silencioso: se mantienen los textos por defecto
            });

        return () => {
            isMounted = false;
        };
    }, []);

    return settings;
}
