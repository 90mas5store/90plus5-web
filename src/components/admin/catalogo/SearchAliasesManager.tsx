'use client';

import { useMemo, useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import EntityList from '@/components/admin/ui/EntityList';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading } from '@/components/admin/ui/ListState';
import Segmented from '@/components/admin/ui/Segmented';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import type { QuickSearchChipConfig, SearchSettingsConfig } from '@/lib/search/searchSettingsTypes';
import SearchTester from './search/SearchTester';
import ShortcutSheet from './search/ShortcutSheet';
import { useSearchSettings } from './search/useSearchSettings';
import { dropRule, listRules, putRule, type WordRule, type WordRuleKind } from './search/wordRules';
import WordRuleSheet from './search/WordRuleSheet';

type View = WordRuleKind | 'shortcuts';

const VIEWS: { value: View; label: string }[] = [
    { value: 'aliases', label: 'Apodos' },
    { value: 'synonyms', label: 'Palabras' },
    { value: 'shortcuts', label: 'Atajos' },
];
const PLACEHOLDER: Record<View, string> = {
    aliases: 'Buscar por equipo o apodo',
    synonyms: 'Buscar palabra',
    shortcuts: 'Buscar atajo',
};

export default function SearchAliasesManager() {
    const { settings, catalog, failed, saving, save } = useSearchSettings();
    const [view, setView] = useState<View>('aliases');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [rule, setRule] = useState<WordRule | 'new' | null>(null);
    const [shortcut, setShortcut] = useState<QuickSearchChipConfig | 'new' | null>(null);
    const teamNames = useMemo(() => [...new Set((catalog?.products ?? []).map(({ equipo }) => equipo).filter(Boolean))].sort(), [catalog]);

    if (failed) return <section className={CARD}><ListEmpty title="No se pudo cargar el buscador">Recargá la página para intentarlo de nuevo.</ListEmpty></section>;
    if (!settings) return <section className={CARD}><ListLoading label="Cargando el buscador" /></section>;

    const kind = view === 'shortcuts' ? null : view;
    const rows: { id: string; title: string; details: (string | false)[]; active: boolean; open: () => void }[] = kind
        ? listRules(settings, kind).map((item) => ({ id: item.id, title: item.target, details: [!item.active && 'Apagado', item.words.join(', ')], active: item.active, open: () => setRule(item) }))
        : settings.quickChips.map((item) => ({ id: item.id, title: item.label, details: [!item.active && 'Oculto', item.href], active: item.active, open: () => setShortcut(item) }));
    const paged = pageOf(matchText(rows, search, ({ title, details }) => [title, ...details.map((detail) => detail || null)]), page);

    const close = () => {
        setRule(null);
        setShortcut(null);
    };
    const apply = async (next: SearchSettingsConfig, message: string) => {
        if (await save(next, message)) close();
    };

    return (
        <div className="space-y-4">
            <SearchTester catalog={catalog} settings={settings} />
            <EntityList
                title={VIEWS.find(({ value }) => value === view)!.label}
                count={rows.length}
                addLabel="Agregar"
                onAdd={() => (kind ? setRule('new') : setShortcut('new'))}
                search={search}
                onSearch={setSearch}
                searchPlaceholder={PLACEHOLDER[view]}
                filters={
                    <Segmented
                        label="Reglas del buscador"
                        options={VIEWS}
                        value={view}
                        onChange={(next) => {
                            setView(next);
                            setSearch('');
                            setPage(1);
                        }}
                    />
                }
                loading={false}
                page={paged.page}
                totalPages={paged.totalPages}
                onPageChange={setPage}
            >
                {paged.rows.map((row) => (
                    <ListRow key={row.id} title={row.title} details={row.details} dimmed={!row.active} onOpen={row.open} openLabel={`Editar ${row.title}`} />
                ))}
            </EntityList>
            {kind && rule && (
                <WordRuleSheet
                    kind={kind}
                    rule={rule === 'new' ? null : rule}
                    teamNames={teamNames}
                    saving={saving}
                    onSave={(next) => apply(putRule(settings, kind, next), 'Guardado')}
                    onDelete={(id) => apply(dropRule(settings, kind, id), 'Borrado')}
                    onClose={close}
                />
            )}
            {shortcut && (
                <ShortcutSheet
                    shortcut={shortcut === 'new' ? null : shortcut}
                    saving={saving}
                    onSave={(next) => {
                        const exists = settings.quickChips.some(({ id }) => id === next.id);
                        const quickChips = exists ? settings.quickChips.map((item) => (item.id === next.id ? next : item)) : [...settings.quickChips, next];
                        return apply({ ...settings, quickChips }, 'Guardado');
                    }}
                    onDelete={(id) => apply({ ...settings, quickChips: settings.quickChips.filter((item) => item.id !== id) }, 'Borrado')}
                    onClose={close}
                />
            )}
        </div>
    );
}
