import { Shirt, MessageCircle } from 'lucide-react';
import { QuickClub } from '@/types/search';
import SearchLink from '@/components/search/SearchLink';
import { BUSINESS_LOGIC } from '@/lib/constants';
import { buildCatalogHref } from '@/lib/seo/catalogRoutes';
import { buttonClass } from '@/lib/ui/button';

interface SearchNoResultsProps {
    query: string;
    topClubs: QuickClub[];
    onOpen: (href: string) => void;
}

export default function SearchNoResults({
    query: cleanQuery,
    topClubs,
    onOpen,
}: SearchNoResultsProps) {
    const whatsappMsg = encodeURIComponent(
        `¡Hola 90+5 Store! Busqué "${cleanQuery}" en la tienda online y no lo encontré. ¿Me podrían confirmar si lo pueden traer bajo pedido?`
    );
    const whatsappUrl = `https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${whatsappMsg}`;

    const handleWhatsAppClick = () => {
        const win = window as unknown as { trackEvent?: (type: string, data: Record<string, unknown>) => void };
        if (typeof window !== 'undefined' && win.trackEvent) {
            win.trackEvent('whatsapp_click', {
                slug: 'busqueda-sin-resultados',
                productName: `Consulta Bajo Pedido: ${cleanQuery}`,
            });
        }
    };

    return (
        <div className="px-5 py-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-gray-400">
                <Shirt className="w-6 h-6 text-gray-400" />
            </div>
            <div>
                <p className="text-sm text-gray-300 font-medium">
                    No encontramos en catálogo{' '}
                    <span className="text-white font-bold">&quot;{cleanQuery}&quot;</span>
                </p>
                <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto leading-relaxed">
                    Escribinos y te decimos si podemos traerla por encargo, en qué talla y a qué precio.
                </p>
            </div>

            {/* Rescate contextual directo a WhatsApp con el término buscado */}
            <div className="flex justify-center">
                <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleWhatsAppClick}
                    className={buttonClass('primary', 'md')}
                >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Pedir &quot;{cleanQuery}&quot; por WhatsApp</span>
                </a>
            </div>

            {/* Sugerencias de clubes populares */}
            {topClubs.length > 0 && (
                <div className="pt-3 border-t border-white/5">
                    <p className="mb-2 text-sm text-neutral-400">O mirá lo que hay de estos equipos</p>
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {topClubs.slice(0, 5).map((club) => (
                            <SearchLink
                                key={club.name}
                                href={buildCatalogHref({ query: club.query })}
                                onOpen={onOpen}
                                className="inline-flex min-h-11 items-center rounded-xl bg-white/[0.06] px-3.5 text-sm text-neutral-200 transition-colors hover:bg-white/[0.12] hover:text-white"
                            >
                                {club.name}
                            </SearchLink>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
