import React from 'react';
import type { SearchRow } from '@/lib/search-console/types';
import { CARD_CLASS, formatNumber } from './styles';

interface GoogleRowsCardProps {
    title: string;
    description: string;
    emptyText: string;
    rows: SearchRow[];
    /** Las filas son URLs: se muestra solo la ruta y enlazan a la página. */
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
    const labelClass = 'block text-xs sm:text-sm font-semibold text-white truncate';

    return (
        <div className={CARD_CLASS}>
            <div className="pb-3.5 border-b border-white/[0.06]">
                <h2 className="text-sm sm:text-base font-black text-white tracking-tight">{title}</h2>
                <p className="text-xs text-neutral-400 mt-0.5">{description}</p>
            </div>

            {rows.length === 0 ? (
                <p className="text-xs text-neutral-500 text-center py-8">{emptyText}</p>
            ) : (
                <ul className="divide-y divide-white/[0.06]">
                    {rows.map((row) => (
                        <li key={row.key} className="flex items-center justify-between gap-3 py-2.5">
                            <div className="min-w-0">
                                {isUrl ? (
                                    <a
                                        href={row.key}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`${labelClass} hover:underline`}
                                    >
                                        {toPath(row.key)}
                                    </a>
                                ) : (
                                    <span className={labelClass}>{row.key}</span>
                                )}
                                <span className="block text-[11px] text-neutral-500 truncate">
                                    {formatNumber(row.impressions)} impresiones · CTR {row.ctr}% · posición {row.position}
                                </span>
                            </div>
                            <span className="text-xs font-mono font-bold text-white shrink-0">
                                {formatNumber(row.clicks)} {row.clicks === 1 ? 'clic' : 'clics'}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
