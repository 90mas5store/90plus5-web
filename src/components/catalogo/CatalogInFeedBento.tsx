"use client";

import { Sparkles, MessageCircle, ArrowRight, Footprints, Ruler } from "lucide-react";
import { BUSINESS_LOGIC } from "@/lib/constants";

interface InFeedCardProps {
    type: "versions_guide" | "shoe_sizes_guide" | "whatsapp_concierge";
    isShoeCategory?: boolean;
}

export default function CatalogInFeedBento({ type, isShoeCategory = false }: InFeedCardProps) {
    if (type === "shoe_sizes_guide") {
        return (
            <div className="col-span-2 md:col-span-2 lg:col-span-2 rounded-[1.6rem] md:rounded-[1.9rem] overflow-hidden border border-white/10 bg-gradient-to-br from-red-950/35 via-[#0e1017] to-[#07080a] p-5 sm:p-6 flex flex-col justify-between relative shadow-xl hover:border-red-500/30 transition-all duration-300 group min-h-[260px]">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

                <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-[10px] font-bold uppercase tracking-wider mb-2.5">
                        <Footprints className="w-3 h-3 text-red-400" />
                        <span>Guía de Tallas 90+5</span>
                    </div>

                    <h3 className="text-base sm:text-lg md:text-xl font-black text-white tracking-tight leading-snug">
                        ¿Comprás en talla US o Europea (EU)?
                    </h3>

                    <p className="mt-2 text-xs text-white/70 font-medium leading-relaxed">
                        • <strong className="text-white">Doble numeración en vivo:</strong> Usá el selector{" "}
                        <strong className="text-white">US / EU</strong> arriba o dentro de cada par para ver tu medida habitual al instante.
                        <br />• <strong className="text-white">Calculador exacto en CM:</strong> Entrá a cualquier modelo y abrí la guía interactiva para calcular tu talla midiendo tu pie en centímetros.
                    </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-primary" />
                        <span>Equivalencia por marca incluida</span>
                    </span>
                </div>
            </div>
        );
    }

    if (type === "versions_guide") {
        return (
            <div className="col-span-2 md:col-span-2 lg:col-span-2 rounded-[1.6rem] md:rounded-[1.9rem] overflow-hidden border border-white/10 bg-gradient-to-br from-red-950/40 via-[#0e1017] to-[#07080a] p-5 sm:p-6 flex flex-col justify-between relative shadow-xl hover:border-red-500/30 transition-all duration-300 group min-h-[260px]">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

                <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-[10px] font-bold uppercase tracking-wider mb-2.5">
                        <Sparkles className="w-3 h-3 text-red-400" />
                        <span>Guía 90+5 Store</span>
                    </div>

                    <h3 className="text-base sm:text-lg md:text-xl font-black text-white tracking-tight leading-snug">
                        ¿Versión Jugador o Aficionado?
                    </h3>

                    <p className="mt-2 text-xs text-white/70 font-medium leading-relaxed">
                        • <strong className="text-white">Versión Jugador:</strong> Corte entallado atlético, escudos termosellados en relieve y tejido liviano de alta ventilación.
                        <br />• <strong className="text-white">Versión Fan:</strong> Corte estándar cómodo, escudos bordados de alta duración ideales para uso casual.
                    </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-white/50">
                        Ambas con dorsal oficial opcional
                    </span>
                </div>
            </div>
        );
    }

    if (type === "whatsapp_concierge") {
        const whatsappNumber = BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER;
        const message = encodeURIComponent(
            isShoeCategory
                ? "¡Hola 90+5 Store! Estuve viendo la sección de tenis y busco una silueta o color específico que no vi en el catálogo. ¿Me ayudan a cotizarlo?"
                : "¡Hola 90+5 Store! Estuve viendo el catálogo y busco una camiseta que no encontré en la web. ¿Me podrían ayudar a cotizarla?"
        );
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${message}`;
        const handleWhatsAppClick = () => {
            if (typeof window !== "undefined" && window.trackEvent) {
                window.trackEvent("whatsapp_click", {
                    slug: "servicio-concierge-catalogo",
                    productName: isShoeCategory
                        ? "Concierge Tenis (Catálogo)"
                        : "Concierge Camisetas (Catálogo)",
                });
            }
        };

        return (
            <div className="col-span-2 md:col-span-2 lg:col-span-2 rounded-[1.6rem] md:rounded-[1.9rem] overflow-hidden border border-white/10 bg-gradient-to-br from-emerald-950/40 via-[#0e1017] to-[#07080a] p-5 sm:p-6 flex flex-col justify-between relative shadow-xl hover:border-emerald-500/30 transition-all duration-300 group min-h-[260px]">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

                <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-2.5">
                        <MessageCircle className="w-3 h-3 text-emerald-400" />
                        <span>Atención Personalizada</span>
                    </div>

                    <h3 className="text-base sm:text-lg md:text-xl font-black text-white tracking-tight leading-snug">
                        {isShoeCategory
                            ? "¿Buscás una silueta o color específico?"
                            : "¿Buscas una camiseta específica o retro?"}
                    </h3>

                    <p className="mt-2 text-xs text-white/70 font-medium leading-relaxed">
                        {isShoeCategory
                            ? "Si el modelo, colaboración o combinación de color que querés no aparece en la vitrina actual, escribinos y te lo cotizamos directo para envío a toda Honduras."
                            : "Si el club, selección o edición especial que buscas no aparece en la vitrina actual, escribinos y te la cotizamos directo con envío a toda Honduras."}
                    </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-400/80">
                        Envíos a toda Honduras
                    </span>

                    <a
                        href={whatsappUrl}
                        onClick={handleWhatsAppClick}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500 text-white text-xs font-bold transition-all active:scale-95 shadow-sm shrink-0"
                    >
                        <span>Cotizar por WhatsApp</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </a>
                </div>
            </div>
        );
    }

    return null;
}
