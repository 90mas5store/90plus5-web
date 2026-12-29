import { CARD } from '@/components/admin/surfaces';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import ShowMore from '@/components/admin/ui/ShowMore';
import type { SearchRow } from '@/lib/search-console/types';
import { formatNumber, plural } from '../numbers';

interface GoogleRowsCardProps {
    title: string;
    description: string;
    emptyText: string;
    rows: SearchRow[];
    /** Las filas son direcciones: se muestra solo la ruta y enlazan a la página. */
    isUrl?: boolean;
}

function toPath(url: string): string {
    try {
        return decodeURI(new URL(url).pathname);
    } catch {
        return url;
    }
}

export default function GoogleRowsCard({ title, description, emptyText, rows, isUrl = false }: GoogleRowsCardProps) {
    return (
        <section className={CARD}>
            <SectionHeader title={title} description={description} />
            {rows.length === 0 ? (
                <ListEmpty title={emptyText} />
            ) : (
                <ShowMore items={rows}>
                    {(shown) => (
                        <ul className="divide-y divide-white/[0.06]">
                            {shown.map(({ key, clicks, impressions, ctr, position }) => (
                                <li key={key} className="flex min-h-14 items-center justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        {isUrl ? (
                                            <a href={key} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center break-all text-sm font-bold text-white hover:underline">
                                                {toPath(key)}
                                            </a>
                                        ) : (
                                            <span className="break-words text-sm font-bold text-white">{key}</span>
                                        )}
                                        <span className="mt-0.5 block text-xs text-neutral-400">
                                            {plural(impressions, 'aparición', 'apariciones')} · {ctr}% la toca · posición {position}
                                        </span>
                                    </div>
                                    <span className="shrink-0 text-sm font-bold text-white">
                                        {formatNumber(clicks)} {clicks === 1 ? 'clic' : 'clics'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </ShowMore>
            )}
        </section>
    );
}
