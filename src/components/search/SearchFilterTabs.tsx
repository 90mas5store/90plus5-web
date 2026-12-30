import { triggerHaptic } from '@/components/header/haptics';
import type { SearchResult } from '@/types/search';

export type SearchFilter = 'all' | SearchResult['type'];

interface SearchFilterTabsProps {
    active: SearchFilter;
    counts: Record<SearchResult['type'], number>;
    onSelect: (filter: SearchFilter) => void;
}

const LABELS: [SearchResult['type'], string][] = [
    ['player', 'Jugadores'],
    ['product', 'Productos'],
    ['league', 'Ligas'],
    ['category', 'Categorías'],
];

/** Solo aparece si hay resultados de más de un tipo: con uno solo no hay nada que separar. */
export default function SearchFilterTabs({ active, counts, onSelect }: SearchFilterTabsProps) {
    const available = LABELS.filter(([type]) => counts[type] > 0);
    if (available.length < 2) return null;

    return (
        <div className="flex items-center gap-1 overflow-x-auto px-3 py-1 scrollbar-none">
            {([['all', 'Todo'], ...available] as [SearchFilter, string][]).map(([filter, label]) => (
                <button
                    key={filter}
                    type="button"
                    aria-pressed={active === filter}
                    onClick={() => {
                        triggerHaptic(8);
                        onSelect(filter);
                    }}
                    className={`min-h-11 shrink-0 cursor-pointer px-3 text-sm transition-colors ${
                        active === filter ? 'font-bold text-white underline decoration-2 underline-offset-8' : 'font-medium text-neutral-400 hover:text-white'
                    }`}
                >
                    {label}
                    {filter !== 'all' && <span className="ml-1.5 tabular-nums text-neutral-400">{counts[filter]}</span>}
                </button>
            ))}
        </div>
    );
}
