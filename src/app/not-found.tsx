import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageCircle, Search } from 'lucide-react';
import { getSearchSettings } from '@/lib/search/searchSettings';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import { getWhatsappLink } from '@/lib/whatsapp';
import { buttonClass } from '@/lib/ui/button';

export const metadata: Metadata = { title: 'Página no encontrada', robots: { index: false } };

/** Qué hacer cuando el enlace no existe: buscar, ir a lo más pedido o preguntar. */
export default async function NotFound() {
    const { quickChips } = await getSearchSettings();
    const suggestions = quickChips.filter((chip) => chip.active);

    return (
        <div
            className="min-h-dvh bg-[#07080a] text-white px-4 pb-20"
            style={{ paddingTop: 'calc(var(--header-height, 4.5rem) + 3rem)' }}
        >
            <div className="max-w-xl mx-auto">
                <p className="text-sm font-bold text-neutral-400">Error 404</p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">Esta página no existe</h1>
                <p className="mt-2 text-sm sm:text-base text-neutral-300">
                    El enlace cambió o el modelo ya no está publicado. Buscalo por equipo o jugador:
                </p>

                <form action={CATALOG_BASE_PATH} role="search" className="mt-6 flex gap-2">
                    <input
                        type="search"
                        name="query"
                        required
                        minLength={2}
                        aria-label="Buscar en la tienda"
                        placeholder="Equipo, jugador o liga"
                        className="min-w-0 flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-3 text-base text-white placeholder:text-neutral-400 focus:border-white/40"
                    />
                    <button type="submit" className={buttonClass('primary')}>
                        <Search className="w-4 h-4" aria-hidden="true" />
                        Buscar
                    </button>
                </form>

                {suggestions.length > 0 && (
                    <nav aria-labelledby="mas-buscado" className="mt-8">
                        <h2 id="mas-buscado" className="text-base font-extrabold">Lo más buscado</h2>
                        <ul className="mt-2 divide-y divide-white/[0.06]">
                            {suggestions.map(({ id, label, query, href }) => (
                                <li key={id}>
                                    <Link
                                        href={href || `${CATALOG_BASE_PATH}?query=${encodeURIComponent(query)}`}
                                        className="block py-3 text-sm text-neutral-300 hover:text-white"
                                    >
                                        {label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}

                <div className="mt-8 flex flex-wrap gap-3">
                    <a
                        href={getWhatsappLink({ message: 'Hola, no encontré una página en la tienda y busco este modelo: ' })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass('secondary')}
                    >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        Preguntar por WhatsApp
                    </a>
                    <Link href={CATALOG_BASE_PATH} className={buttonClass('secondary')}>Ver todo el catálogo</Link>
                </div>
            </div>
        </div>
    );
}
