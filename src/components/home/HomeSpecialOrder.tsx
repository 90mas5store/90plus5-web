"use client";

import { SITE_CONFIG } from "@/lib/config/site";
import { BUSINESS_LOGIC } from "@/lib/constants";
import { buttonClass } from "@/lib/ui/button";

const MESSAGE = `Hola ${SITE_CONFIG.name}, quisiera cotizar una camiseta especial`;

/** Pedidos de camisas que no están en el catálogo. */
export default function HomeSpecialOrder() {
    return (
        <section aria-labelledby="pedido-especial" className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-9 md:flex-row md:items-center md:justify-between">
            <div>
                <h2 id="pedido-especial" className="text-xl font-black tracking-tight text-white sm:text-3xl">¿No encontrás la que buscás?</h2>
                <p className="mt-1 text-sm text-neutral-300 sm:text-base">Mandanos una foto y te decimos si la podemos traer y cuánto cuesta.</p>
            </div>
            <a
                href={`https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${encodeURIComponent(MESSAGE)}`}
                onClick={() => window.trackEvent?.("whatsapp_click", { slug: "cotizar-camiseta-especial", productName: "Cotización Camiseta Especial (Home)" })}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("primary", "md", "shrink-0")}
            >
                Escribir por WhatsApp
            </a>
        </section>
    );
}
