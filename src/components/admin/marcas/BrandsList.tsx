'use client';

import { Bookmark, Trash2 } from 'lucide-react';
import EntityList from '@/components/admin/ui/EntityList';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import type { Brand } from './types';

interface BrandsListProps {
    brands: Brand[];
    totalCount: number;
    loading: boolean;
    search: string;
    onSearch: (value: string) => void;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    isSuperAdmin: boolean;
    onNew: () => void;
    onEdit: (item: Brand) => void;
    onDelete: (id: string) => void;
}

export default function BrandsList({ brands, totalCount, isSuperAdmin, onNew, onEdit, onDelete, ...list }: BrandsListProps) {
    return (
        <EntityList {...list} title="Marcas" count={totalCount} addLabel="Nueva" onAdd={onNew} searchPlaceholder="Buscar por nombre">
            {brands.map((item) => (
                <ListRow
                    key={item.id}
                    title={item.name}
                    details={[!item.active && 'Oculta', `Lugar ${item.sort_order}`]}
                    image={item.logo_url}
                    icon={<Bookmark aria-hidden className="h-5 w-5" />}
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
