'use client';

import { Tag, Trash2 } from 'lucide-react';
import EntityList from '@/components/admin/ui/EntityList';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import type { Category } from './types';

interface CategoriesListProps {
    categories: Category[];
    totalCount: number;
    loading: boolean;
    search: string;
    onSearch: (value: string) => void;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    isSuperAdmin: boolean;
    onNew: () => void;
    onEdit: (item: Category) => void;
    onDelete: (id: string) => void;
}

export default function CategoriesList({ categories, totalCount, isSuperAdmin, onNew, onEdit, onDelete, ...list }: CategoriesListProps) {
    return (
        <EntityList {...list} title="Categorías" count={totalCount} addLabel="Nueva" onAdd={onNew} searchPlaceholder="Buscar por nombre">
            {categories.map((item) => (
                <ListRow
                    key={item.id}
                    title={item.name}
                    details={[!item.active && 'Oculta', `Lugar ${item.order_index}`]}
                    image={item.icon_url}
                    icon={<Tag aria-hidden className="h-5 w-5" />}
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
