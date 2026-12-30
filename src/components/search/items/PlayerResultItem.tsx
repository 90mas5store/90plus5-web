import { ArrowRight, User } from 'lucide-react';
import ResultRow, { type ResultRowProps } from '@/components/search/ResultRow';
import SearchHighlight from '@/components/search/SearchHighlight';
import type { SearchResult } from '@/types/search';

export default function PlayerResultItem({ item, query, ...row }: Omit<ResultRowProps, 'href'> & { item: SearchResult; query: string }) {
    return (
        <ResultRow {...row} href={item.href}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-base font-black text-white">
                {item.playerNumber || <User className="h-5 w-5 text-neutral-400" />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-white">
                    <SearchHighlight text={item.title} query={query} />
                </span>
                <span className="mt-0.5 line-clamp-2 text-xs text-neutral-400">
                    {[item.subtitle, `${item.productCount} ${item.productCount === 1 ? 'camisa' : 'camisas'}`].filter(Boolean).join(' · ')}
                </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400" />
        </ResultRow>
    );
}
