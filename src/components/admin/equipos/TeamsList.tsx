'use client';

import { Radio, Shield, Trash2 } from 'lucide-react';
import EntityList from '@/components/admin/ui/EntityList';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import Segmented from '@/components/admin/ui/Segmented';
import type { FilterTab, Team } from './types';

const FILTERS: { value: FilterTab; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'clubs', label: 'Clubes' },
    { value: 'national', label: 'Selecciones' },
    { value: 'live', label: 'En vivo' },
];

interface TeamsListProps {
    teams: Team[];
    /** Nombre de la marca de cada equipo. */
    brandOf: (teamId: string) => string | undefined;
    totalCount: number;
    loading: boolean;
    search: string;
    onSearch: (value: string) => void;
    filter: FilterTab;
    onFilter: (filter: FilterTab) => void;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    isSuperAdmin: boolean;
    onNew: () => void;
    onEdit: (team: Team) => void;
    onDelete: (id: string) => void;
    onMatchday: (team: Team) => void;
}

export default function TeamsList({ teams, brandOf, totalCount, filter, onFilter, isSuperAdmin, onNew, onEdit, onDelete, onMatchday, ...list }: TeamsListProps) {
    return (
        <EntityList
            {...list}
            title="Equipos"
            count={totalCount}
            addLabel="Nuevo"
            onAdd={onNew}
            searchPlaceholder="Buscar por equipo o país"
            filters={<Segmented label="Tipo de equipo" options={FILTERS} value={filter} onChange={onFilter} />}
        >
            {teams.map((team) => (
                <ListRow
                    key={team.id}
                    title={team.name}
                    details={[
                        !team.active && 'Oculto',
                        team.is_matchday_active && 'Partido en vivo',
                        team.is_national_team ? 'Selección' : team.country,
                        team.leagues?.name,
                        brandOf(team.id),
                    ]}
                    image={team.logo_url}
                    icon={<Shield aria-hidden className="h-5 w-5" />}
                    dimmed={!team.active}
                    onOpen={() => onEdit(team)}
                    openLabel={`Editar ${team.name}`}
                >
                    <IconButton icon={Radio} label={`Partido en vivo de ${team.name}`} active={team.is_matchday_active} onClick={() => onMatchday(team)} />
                    {isSuperAdmin && <IconButton icon={Trash2} label={`Mover ${team.name} a la papelera`} danger onClick={() => onDelete(team.id)} />}
                </ListRow>
            ))}
        </EntityList>
    );
}
