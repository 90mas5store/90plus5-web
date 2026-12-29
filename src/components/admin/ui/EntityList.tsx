import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading } from './ListState';
import Pager from './Pager';
import SearchInput from './SearchInput';
import SectionHeader from './SectionHeader';

interface EntityListProps {
    title: string;
    count: number;
    addLabel: string;
    onAdd: () => void;
    search: string;
    onSearch: (value: string) => void;
    searchPlaceholder: string;
    /** Filtros debajo del buscador. */
    filters?: ReactNode;
    loading: boolean;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    /** Las filas (`ListRow`). */
    children: ReactNode[];
}

/** Lista con buscador, páginas y botón de crear: equipos, ligas, categorías y marcas. */
export default function EntityList({
    title, count, addLabel, onAdd, search, onSearch, searchPlaceholder, filters, loading, page, totalPages, onPageChange, children,
}: EntityListProps) {
    return (
        <section className={CARD}>
            <SectionHeader title={title} count={count}>
                <button type="button" onClick={onAdd} className={`${PRIMARY} min-h-11`}>
                    <Plus aria-hidden className="h-4 w-4" />
                    {addLabel}
                </button>
            </SectionHeader>
            <SearchInput value={search} onChange={onSearch} placeholder={searchPlaceholder} />
            {filters && <div className="mt-2">{filters}</div>}
            <div className="mt-2">
                {loading ? (
                    <ListLoading label={`Cargando ${title.toLowerCase()}`} />
                ) : children.length === 0 ? (
                    <ListEmpty title="No hay resultados">Probá con otra búsqueda.</ListEmpty>
                ) : (
                    <ul className="divide-y divide-white/[0.06]">{children}</ul>
                )}
            </div>
            {!loading && <Pager page={page} totalPages={totalPages} onChange={onPageChange} />}
        </section>
    );
}
