import type { CatalogSeoContent } from '@/lib/catalog/catalogEntities';

interface CatalogSeoIntroProps {
    content: CatalogSeoContent;
}

/**
 * Texto descriptivo de la página de equipo/liga/categoría/marca, al final de la grilla.
 * Tipografía limpia, sin cajas: da contexto al cliente (versiones, tiempos, envíos)
 * y contenido real a Google. Misma estructura en móvil y PC.
 */
export default function CatalogSeoIntro({ content }: CatalogSeoIntroProps) {
    if (!content.paragraphs.length) return null;

    return (
        <section
            aria-labelledby="catalog-seo-title"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 border-t border-white/[0.08]"
        >
            <div className="max-w-3xl">
                <h2 id="catalog-seo-title" className="text-lg sm:text-2xl font-black text-white tracking-tight">
                    {content.heading}
                </h2>
                <div className="mt-3 space-y-3 text-sm sm:text-base text-white/80 leading-relaxed">
                    {content.paragraphs.map((p, i) => (
                        <p key={i}>{p}</p>
                    ))}
                </div>
                {content.faqs.length > 0 && (
                    <div className="mt-8 divide-y divide-white/[0.06]">
                        {content.faqs.map(({ question, answer }) => (
                            <div key={question} className="py-4">
                                <h3 className="text-sm sm:text-base font-bold text-white">{question}</h3>
                                <p className="mt-1.5 text-sm sm:text-base text-white/80 leading-relaxed">{answer}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
