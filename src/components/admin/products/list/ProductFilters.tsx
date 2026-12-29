'use client';

import { useState } from 'react';
import { LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import IconButton from '@/components/admin/ui/IconButton';
import SearchInput from '@/components/admin/ui/SearchInput';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { PRODUCT_AUDIENCES } from '@/lib/products/audiences';
import { hasFilters, UNISEX } from '@/lib/products/editor/catalogList';
import { DEFAULT_VIEW, type CatalogView, type FilterStatus } from '@/lib/products/editor/catalogView';
import type { CatalogOption } from './useProductList';

const STATUSES: { id: FilterStatus; name: string }[] = [
    { id: 'active', name: 'A la vista' },
    { id: 'inactive', name: 'Ocultos' },
    { id: 'featured', name: 'Destacados' },
];

interface ProductFiltersProps {
    view: CatalogView;
    onChange: (change: Partial<CatalogView>) => void;
    categories: CatalogOption[];
    leagues: CatalogOption[];
    seasons: string[];
}

export default function ProductFilters({ view, onChange, categories, leagues, seasons }: ProductFiltersProps) {
    const [open, setOpen] = useState(false);
    const filtered = hasFilters(view);
    const isGrid = view.mode === 'grid';

    const select = (key: 'status' | 'category' | 'league' | 'gender' | 'season', label: string, options: CatalogOption[]) => (
        <Field label={label}>
            {(id) => (
                <select id={id} value={view[key]} onChange={(event) => onChange({ [key]: event.target.value })} className={CONTROL}>
                    <option value="all">Todos</option>
                    {options.map((option) => (
                        <option key={option.id} value={option.id}>
                            {option.name}
                        </option>
                    ))}
                </select>
            )}
        </Field>
    );

    return (
        <div className="mb-2">
            <div className="flex items-center">
                <SearchInput value={view.search} onChange={(search) => onChange({ search })} placeholder="Buscar por equipo o nombre" className="min-w-0 flex-1" />
                <IconButton icon={SlidersHorizontal} label={open ? 'Cerrar filtros' : 'Filtrar'} active={filtered || open} onClick={() => setOpen((value) => !value)} />
                <IconButton icon={isGrid ? List : LayoutGrid} label={isGrid ? 'Ver en lista' : 'Ver con fotos grandes'} onClick={() => onChange({ mode: isGrid ? 'list' : 'grid' })} />
            </div>
            {open && (
                <div className="grid grid-cols-2 gap-3 pt-4 md:grid-cols-5">
                    {select('status', 'Estado', STATUSES)}
                    {select('category', 'Categoría', categories)}
                    {select('league', 'Liga', leagues)}
                    {select('gender', 'Para', PRODUCT_AUDIENCES.map(({ value, label }) => ({ id: value || UNISEX, name: label })))}
                    {select('season', 'Temporada', seasons.map((season) => ({ id: season, name: season })))}
                    {filtered && (
                        <button type="button" onClick={() => onChange({ ...DEFAULT_VIEW, search: view.search, mode: view.mode })} className={`${TEXT_BUTTON} col-span-full justify-self-start`}>
                            Quitar filtros
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
