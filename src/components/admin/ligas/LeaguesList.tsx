'use client';

import { Trophy, Trash2 } from 'lucide-react';
import EntityList from '@/components/admin/ui/EntityList';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import type { League } from './types';

interface LeaguesListProps {
    leagues: League[];
    totalCount: number;
    loading: boolean;
    search: string;
    onSearch: (value: string) => void;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    isSuperAdmin: boolean;
    onNew: () => void;
    onEdit: (item: League) => void;
    onDelete: (id: string) => void;
}

export default function LeaguesList({ leagues, totalCount, isSuperAdmin, onNew, onEdit, onDelete, ...list }: LeaguesListProps) {
    return (
        <EntityList {...list} title="Ligas" count={totalCount} addLabel="Nueva" onAdd={onNew} searchPlaceholder="Buscar por nombre">
            {leagues.map((item) => (
                <ListRow
                    key={item.id}
                    title={item.name}
                    details={[!item.active && 'Oculta', `Lugar ${item.sort_order}`, item.categories?.name, item.season, (item.show_in_home ?? item.show_on_home ?? true) && 'En la portada']}
                    image={item.image_url}
                    icon={<Trophy aria-hidden className="h-5 w-5" />}
                    dimmed={!item.active}
                    onOpen={() => onEdit(item)}
                    openLabel={`Editar ${item.name}`}
                >
                    {isSuperAdmin && <IconButton icon={Trash2} label={`Mover ${item.name} a la papelera`} danger onClick={() => onDelete(item.id)} />}
                </ListRow>
            ))}
        </EntityList>
    );
}
