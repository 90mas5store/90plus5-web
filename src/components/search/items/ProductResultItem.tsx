import ProductImage from '@/components/ProductImage';
import ResultRow, { type ResultRowProps } from '@/components/search/ResultRow';
import SearchHighlight from '@/components/search/SearchHighlight';
import { formatPrice } from '@/lib/products/price';
import type { SearchResult } from '@/types/search';

/** Partido de hoy o en curso, en una línea. */
function matchText(item: SearchResult): string | null {
    if (item.isLive) return ['En vivo', item.liveScore, item.liveMinute].filter(Boolean).join(' · ');
    return item.isUpcoming ? 'Juega hoy' : null;
}

export default function ProductResultItem({ item, query, ...row }: Omit<ResultRowProps, 'href'> & { item: SearchResult; query: string }) {
    const match = matchText(item);
    return (
        <ResultRow {...row} href={item.href}>
            <span className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-neutral-900">
                <ProductImage src={item.image || ''} alt="" width={44} height={56} className="h-full w-full object-cover" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-white">
                    <SearchHighlight text={item.title} query={query} />
                </span>
                {item.subtitle && <span className="mt-0.5 line-clamp-2 text-xs text-neutral-300">{item.subtitle}</span>}
                {match && <span className="mt-0.5 block text-xs font-semibold text-red-400">{match}</span>}
            </span>
            {item.price != null && (
                <span className="shrink-0 text-right text-sm font-black tabular-nums text-white">
                    {item.hasPriceRange && <span className="block text-xs font-medium text-neutral-400">Desde</span>}
                    L {formatPrice(item.price)}
                </span>
            )}
        </ResultRow>
    );
}
