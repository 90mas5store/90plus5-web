import Image from 'next/image';
import { ArrowRight, Sparkles, Trophy } from 'lucide-react';
import ResultRow, { type ResultRowProps } from '@/components/search/ResultRow';
import SearchHighlight from '@/components/search/SearchHighlight';
import type { SearchResult } from '@/types/search';

export default function CategoryResultItem({ item, query, ...row }: Omit<ResultRowProps, 'href'> & { item: SearchResult; query: string }) {
    const Icon = item.type === 'league' ? Trophy : Sparkles;
    return (
        <ResultRow {...row} href={item.href}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/[0.06]">
                {item.image ? (
                    <Image src={item.image} alt="" width={22} height={22} className="object-contain opacity-85 brightness-0 invert" />
                ) : (
                    <Icon className="h-4 w-4 text-neutral-300" />
                )}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-white">
                    <SearchHighlight text={item.title} query={query} />
                </span>
                <span className="mt-0.5 block text-xs text-neutral-400">{item.subtitle}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400" />
        </ResultRow>
    );
}
