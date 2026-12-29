import { useMemo, useState } from 'react';
import { useSettingsForm } from '@/hooks/useSettingsForm';
import { matchText } from '@/lib/admin/pagedList';
import type { LeagueDefinition, TeamDiscoveryMapping } from '@/lib/matchdayLeagues';

interface Followed {
    /** Agregados desde el admin; los de fábrica no se pueden quitar, solo apagar. */
    custom: LeagueDefinition[];
    disabled: string[];
}

interface Directory {
    defaults: LeagueDefinition[];
    suggested: LeagueDefinition[];
    teams: TeamDiscoveryMapping[];
}

const NOTHING: Followed = { custom: [], disabled: [] };
const EMPTY_DIRECTORY: Directory = { defaults: [], suggested: [], teams: [] };
const MIN_QUERY = 2;

const leagueText = ({ name, country, slug, keywords }: LeagueDefinition) => [name, country, slug, ...(keywords ?? [])];

export function useTorneosManager() {
    const [directory, setDirectory] = useState(EMPTY_DIRECTORY);
    const [savedForm, setSavedForm] = useState(NOTHING);
    const [query, setQuery] = useState('');
    const { form, setForm, save: send, ...rest } = useSettingsForm<Followed>({
        endpoint: '/api/admin/settings/torneos',
        initial: NOTHING,
        saved: 'Torneos guardados',
        read: ({ default_leagues = [], custom_leagues = [], disabled_leagues = [], suggested_leagues = [], popular_teams = [] }) => {
            const known = new Set(default_leagues.map(({ slug }: LeagueDefinition) => slug));
            // Alguno agregado a mano pasó después a venir de fábrica: se cuenta una sola vez
            const loaded = { custom: custom_leagues.filter(({ slug }: LeagueDefinition) => !known.has(slug)), disabled: disabled_leagues };
            setDirectory({ defaults: default_leagues, suggested: suggested_leagues, teams: popular_teams });
            setSavedForm(loaded);
            return loaded;
        },
    });

    const followed = useMemo(() => [...directory.defaults, ...form.custom], [directory.defaults, form.custom]);
    const bySlug = useMemo(() => new Map([...directory.suggested, ...followed].map((league) => [league.slug, league])), [directory.suggested, followed]);
    const followedSlugs = useMemo(() => new Set(followed.map(({ slug }) => slug)), [followed]);
    const disabledSlugs = useMemo(() => new Set(form.disabled), [form.disabled]);
    const customSlugs = useMemo(() => new Set(form.custom.map(({ slug }) => slug)), [form.custom]);

    const isSearching = query.trim().length >= MIN_QUERY;
    /** Por equipo se encuentran los torneos donde juega; por nombre o país, el torneo mismo. */
    const found = useMemo(() => {
        if (!isSearching) return [];
        const teams = matchText(directory.teams, query, ({ name, aliases }) => [name, ...aliases]);
        const slugs = new Set(teams.flatMap(({ leagueSlugs }) => leagueSlugs));
        matchText([...bySlug.values()], query, leagueText).forEach(({ slug }) => slugs.add(slug));
        return [...slugs].map((slug) => bySlug.get(slug)).filter((league): league is LeagueDefinition => Boolean(league));
    }, [isSearching, directory.teams, query, bySlug]);

    const add = (league: LeagueDefinition) => setForm((prev) => ({ ...prev, custom: [...prev.custom, league] }));
    const remove = (slug: string) =>
        setForm((prev) => ({ custom: prev.custom.filter((league) => league.slug !== slug), disabled: prev.disabled.filter((item) => item !== slug) }));
    const toggle = (slug: string, isOn: boolean) =>
        setForm((prev) => ({ ...prev, disabled: isOn ? prev.disabled.filter((item) => item !== slug) : [...prev.disabled, slug] }));

    const save = async () => {
        const sent = form;
        if (await send({ custom_leagues: sent.custom, disabled_leagues: sent.disabled })) setSavedForm(sent);
    };

    return {
        ...rest,
        followed,
        found,
        isSearching,
        query,
        setQuery,
        isFollowed: (slug: string) => followedSlugs.has(slug),
        isOn: (slug: string) => followedSlugs.has(slug) && !disabledSlugs.has(slug),
        isCustom: (slug: string) => customSlugs.has(slug),
        isDirty: form !== savedForm,
        add,
        remove,
        toggle,
        save,
        discard: () => setForm(savedForm),
    };
}

export type TorneosManager = ReturnType<typeof useTorneosManager>;
