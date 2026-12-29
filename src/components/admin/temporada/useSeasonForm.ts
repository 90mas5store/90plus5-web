import toast from 'react-hot-toast';
import { useSettingsForm } from '@/hooks/useSettingsForm';
import { DEFAULT_SEASON_SETTINGS, defaultSeasonTitle, shortenSeason, type SeasonSettings } from '@/lib/config/seasonDefaults';

/** Largo máximo de la abreviatura que acepta la ruta. */
const SHORT_LENGTH = 10;

export function useSeasonForm() {
    const { form, setForm, save: send, ...rest } = useSettingsForm<SeasonSettings>({
        endpoint: '/api/admin/settings/season',
        initial: DEFAULT_SEASON_SETTINGS,
        saved: 'Temporada guardada',
        read: ({ season = '', badge, title, subtitle, buttonText }) => ({
            season,
            seasonShort: shortenSeason(season),
            badge: badge || DEFAULT_SEASON_SETTINGS.badge,
            title: title || defaultSeasonTitle(season),
            subtitle: subtitle || DEFAULT_SEASON_SETTINGS.subtitle,
            buttonText: buttonText || DEFAULT_SEASON_SETTINGS.buttonText,
        }),
    });

    const set = (patch: Partial<SeasonSettings>) => setForm((prev) => ({ ...prev, ...patch }));

    /** El título sigue a la temporada mientras sea el automático; uno propio se respeta. */
    const setSeason = (season: string) =>
        setForm((prev) => ({
            ...prev,
            season,
            title: prev.title === defaultSeasonTitle(prev.season.trim()) ? defaultSeasonTitle(season.trim()) : prev.title,
        }));

    const save = () => {
        const season = form.season.trim();
        if (!season) {
            toast.error('Escribí la temporada');
            return;
        }
        send({
            season,
            seasonShort: shortenSeason(season).slice(0, SHORT_LENGTH),
            badge: form.badge.trim() || DEFAULT_SEASON_SETTINGS.badge,
            title: form.title.trim() || defaultSeasonTitle(season),
            subtitle: form.subtitle.trim() || DEFAULT_SEASON_SETTINGS.subtitle,
            buttonText: form.buttonText.trim() || DEFAULT_SEASON_SETTINGS.buttonText,
        });
    };

    return { ...rest, form, set, setSeason, save };
}
