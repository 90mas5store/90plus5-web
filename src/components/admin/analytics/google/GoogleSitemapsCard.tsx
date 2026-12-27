import React from 'react';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import type { SearchSitemap } from '@/lib/search-console/types';
import { CARD_CLASS, formatNumber } from './styles';

function describe(sitemap: SearchSitemap): string {
    const read = sitemap.lastDownloaded
        ? `leído por Google el ${formatDateKeyInStoreTz(sitemap.lastDownloaded)}`
        : 'Google aún no lo ha leído';
    return [
        `${formatNumber(sitemap.submittedUrls)} URLs`,
        read,
        sitemap.isPending && 'en proceso',
        `${sitemap.errors} errores`,
        `${sitemap.warnings} advertencias`,
    ]
        .filter(Boolean)
        .join(' · ');
}

export default function GoogleSitemapsCard({ sitemaps }: { sitemaps: SearchSitemap[] | null }) {
    return (
        <div className={CARD_CLASS}>
            <div className="pb-3.5 border-b border-white/[0.06]">
                <h2 className="text-sm sm:text-base font-black text-white tracking-tight">Sitemap</h2>
                <p className="text-xs text-neutral-400 mt-0.5">Lista de páginas que Google usa para descubrir la tienda</p>
            </div>
            {!sitemaps?.length ? (
                <p className="text-xs text-neutral-500 text-center py-8">
                    {sitemaps
                        ? 'No hay ningún sitemap enviado. Agrégalo en Search Console → Sitemaps.'
                        : 'Google no devolvió el estado del sitemap. Intenta actualizar más tarde.'}
                </p>
            ) : (
                <ul className="divide-y divide-white/[0.06]">
                    {sitemaps.map((sitemap) => (
                        <li key={sitemap.path} className="py-2.5">
                            <span className="block text-xs sm:text-sm font-semibold text-white break-all">{sitemap.path}</span>
                            <span className={`block text-[11px] ${sitemap.errors > 0 ? 'text-primary' : 'text-neutral-500'}`}>
                                {describe(sitemap)}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
