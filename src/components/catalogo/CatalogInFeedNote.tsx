"use client";

import { MessageCircle } from "lucide-react";
import { BUSINESS_LOGIC } from "@/lib/constants";
import { PRODUCT_DETAIL_FIELDS, type ProductDetailsSettings } from "@/lib/config/productDetails";
import { buttonClass } from "@/lib/ui/button";

/** Franja entre productos: ocupa la fila completa para no parecer una tarjeta más. */
const NOTE = "col-span-full rounded-2xl border border-white/[0.08] bg-[#0b0c10] p-5 sm:px-6";
const TITLE = "text-base sm:text-lg font-extrabold text-white tracking-tight";

/** Diferencia entre versiones, con los mismos textos de la ficha (se editan en el admin). */
export function VersionsNote({ details }: { details: ProductDetailsSettings }) {
    const versions = PRODUCT_DETAIL_FIELDS.filter(({ id }) => (id === "player" || id === "fan") && details[id]);
    if (versions.length < 2) return null;

    return (
        <aside aria-label="Diferencia entre versiones" className={NOTE}>
            <h3 className={TITLE}>¿Qué versión te conviene?</h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2 sm:gap-8">
                {versions.map(({ id, label }) => (
                    <div key={id}>
                        <dt className="text-sm font-bold text-white">{label}</dt>
                        <dd className="mt-0.5 text-sm text-neutral-400 leading-relaxed">{details[id]}</dd>
                    </div>
                ))}
            </dl>
        </aside>
    );
}

/** Salida para quien no encontró lo que buscaba. */
export function AskForModelNote({ isShoeCategory }: { isShoeCategory: boolean }) {
    const item = isShoeCategory ? "unos tenis" : "una camisa";
    const message = `¡Hola 90+5 Store! Busco ${item} que no encontré en el catálogo. ¿Me ayudan a cotizarlo?`;

    return (
        <aside
            aria-label="Pedir un modelo que no está en el catálogo"
            className={`${NOTE} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
        >
            <div>
                <h3 className={TITLE}>¿No ves el modelo que buscás?</h3>
                <p className="mt-0.5 text-sm text-neutral-400">Decinos cuál es y te decimos si lo podemos traer.</p>
            </div>
            <a
                href={`https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`}
                onClick={() =>
                    window.trackEvent?.("whatsapp_click", {
                        slug: "servicio-concierge-catalogo",
                        productName: `Concierge ${isShoeCategory ? "Tenis" : "Camisetas"} (Catálogo)`,
                    })
                }
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("secondary", "md", "shrink-0")}
            >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                Preguntar por WhatsApp
            </a>
        </aside>
    );
}
