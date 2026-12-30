"use client";

import { Shirt, Footprints, RotateCcw, MessageCircle } from "lucide-react";
import { BUSINESS_LOGIC } from "@/lib/constants";
import { buttonClass } from "@/lib/ui/button";

interface CatalogEmptyStateProps {
    queryParam?: string | null;
    isShoeCategory?: boolean;
    hasFilters: boolean;
    onClearFilters: () => void;
}

export default function CatalogEmptyState({
    queryParam,
    isShoeCategory = false,
    hasFilters,
    onClearFilters,
}: CatalogEmptyStateProps) {
    const cleanQuery = queryParam?.trim() || "";
    const whatsappMessage = encodeURIComponent(
        cleanQuery
            ? `¡Hola 90+5 Store! Busqué "${cleanQuery}" en el catálogo online y no lo encontré, ¿me podrían ayudar a cotizarlo?`
            : isShoeCategory
            ? "¡Hola 90+5 Store! Busco un modelo de tenis en mi talla y no lo vi con los filtros actuales, ¿me ayudan a revisarlo?"
            : "¡Hola 90+5 Store! No encontré un modelo en el catálogo online, ¿me podrían ayudar a cotizarlo?"
    );
    const whatsappUrl = `https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${whatsappMessage}`;

    const handleWhatsAppClick = () => {
        if (typeof window !== "undefined" && window.trackEvent) {
            window.trackEvent("whatsapp_click", {
                slug: "catalogo-sin-resultados",
                productName: cleanQuery
                    ? `Consulta: ${cleanQuery}`
                    : "Consulta (Sin resultados)",
            });
        }
    };

    return (
        <div className="text-center py-14 sm:py-20 px-4 max-w-xl mx-auto">
            <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-white/50 mb-5 shadow-xl shadow-black/50">
                {isShoeCategory ? (
                    <Footprints className="w-7 h-7 sm:w-8 sm:h-8 text-primary/75" />
                ) : (
                    <Shirt className="w-7 h-7 sm:w-8 sm:h-8 text-primary/75" />
                )}
            </div>

            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight mb-2">
                {cleanQuery
                    ? `No encontramos resultados para "${cleanQuery}"`
                    : isShoeCategory
                    ? "No encontramos pares con estos filtros"
                    : "No encontramos prendas con estos filtros"}
            </h3>

            <p className="text-white/60 text-xs sm:text-sm font-medium mb-7 leading-relaxed">
                {cleanQuery
                    ? "Si buscás un modelo, edición o combinación de color específica que aún no está publicada, escribinos y te ayudamos a cotizarla."
                    : isShoeCategory
                    ? "Probá cambiando la talla seleccionada, marca o rango de precio, o consultanos directo por WhatsApp el modelo que buscás."
                    : "Probá relajando los filtros activos o consultanos por WhatsApp el modelo que estás buscando."}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={onClearFilters}
                    className={buttonClass('secondary', 'md', 'w-full sm:w-auto')}
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{hasFilters ? "Limpiar filtros" : "Ver todo el catálogo"}</span>
                </button>

                <a
                    href={whatsappUrl}
                    onClick={handleWhatsAppClick}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass('primary', 'md', 'w-full sm:w-auto')}
                >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>
                        {cleanQuery ? `Consultar "${cleanQuery}"` : "Preguntar por WhatsApp"}
                    </span>
                </a>
            </div>
        </div>
    );
}
