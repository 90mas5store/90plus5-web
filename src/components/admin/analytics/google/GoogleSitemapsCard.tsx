import { CARD } from '@/components/admin/surfaces';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import type { SearchSitemap } from '@/lib/search-console/types';
import { formatDate } from '@/lib/utils';
import { plural } from '../numbers';

const describe = ({ submittedUrls, lastDownloaded, isPending, errors, warnings }: SearchSitemap) =>
    [
        plural(submittedUrls, 'página', 'páginas'),
        lastDownloaded ? `Google lo leyó el ${formatDate(lastDownloaded, false)}` : 'Google aún no lo leyó',
        isPending && 'en proceso',
        plural(errors, 'error', 'errores'),
        plural(warnings, 'advertencia', 'advertencias'),
    ]
        .filter(Boolean)
        .join(' · ');

export default function GoogleSitemapsCard({ sitemaps }: { sitemaps: SearchSitemap[] | null }) {
    return (
        <section className={CARD}>
            <SectionHeader title="Mapa del sitio" description="La lista de páginas que Google usa para descubrir la tienda." />
            {!sitemaps ? (
                <ListEmpty title="Google no respondió">Tocá «Actualizar» más tarde.</ListEmpty>
            ) : sitemaps.length === 0 ? (
                <ListEmpty title="No hay ningún mapa enviado">Agregalo en Search Console, en la parte de Sitemaps.</ListEmpty>
            ) : (
                <ul className="divide-y divide-white/[0.06]">
                    {sitemaps.map((sitemap) => (
                        <li key={sitemap.path} className="py-2.5">
                            <span className="block break-all text-sm font-bold text-white">{sitemap.path}</span>
                            <span className={`mt-0.5 block text-xs ${sitemap.errors > 0 ? 'text-primary' : 'text-neutral-400'}`}>{describe(sitemap)}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
