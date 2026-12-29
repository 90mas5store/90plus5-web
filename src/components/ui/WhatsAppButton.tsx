"use client";

import { usePathname } from "next/navigation";
import { motion } from "@/lib/motion";
import { useConsentLevel } from "@/hooks/useConsentLevel";
import { HIDDEN_IN_QUIET_ZONE } from "@/lib/ui/quietZone";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { BUSINESS_LOGIC } from "@/lib/constants";
import { hidesFloatingHelp } from "@/lib/navigation/purchaseFlow";

export default function WhatsAppButton() {
    const pathname = usePathname();
    const consent = useConsentLevel();
    const phoneNumber = BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER;
    const message = "Hola, estoy interesado en una camiseta. ¿Me ayudan?";

    // En el recorrido de compra la ayuda va dentro del contenido, sin tapar precios ni botones
    // y espera a que se responda el aviso de cookies para no amontonarse sobre los botones
    if (hidesFloatingHelp(pathname) || consent === null) {
        return null;
    }

    const handleClick = () => {
        if (typeof window !== "undefined" && window.trackEvent) {
            window.trackEvent("whatsapp_click", {
                slug: "boton-flotante",
                productName: "Consulta General (Botón Flotante)",
            });
        }
        const url = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
        window.open(url, "_blank");
    };

    return (
        <motion.button
            onClick={handleClick}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            className={`${HIDDEN_IN_QUIET_ZONE} fixed bottom-[calc(5.75rem_+_env(safe-area-inset-bottom)_+_var(--consent-height,0px))] right-4 md:bottom-[calc(1.5rem_+_var(--consent-height,0px))] md:right-6 z-40 p-3 md:p-4 bg-[#25D366] text-white rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.45)] active:scale-95 transition-all flex items-center justify-center group`}
            aria-label="Contactar por WhatsApp"
        >
            <WhatsAppIcon className="w-6 h-6 md:w-8 md:h-8" />

            {/* Tooltip opcional en Desktop */}
            <span className="hidden md:block absolute right-full mr-4 px-3 py-1 bg-black/70 backdrop-blur-md border border-white/10 text-white text-xs font-bold rounded-tag opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                ¿Ayuda con tu talla?
            </span>
        </motion.button>
    );
}
