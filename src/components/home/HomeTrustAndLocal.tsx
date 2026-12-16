"use client";

import Link from "next/link";
import { BUSINESS_LOGIC } from "@/lib/constants";

const PILLARS = [
    {
        title: "Tegucigalpa y los 18 departamentos",
        desc: "Punto de entrega en la capital y envíos seguros a todo Honduras.",
    },
    {
        title: "Pagos locales",
        desc: "Transferencia bancaria (BAC, Atlántida, Ficohsa, Banpaís) o tarjeta.",
    },
    {
        title: "Dorsal oficial",
        desc: "Nombre y número de tu jugador favorito, con la tipografía del club.",
    },
    {
        title: "Garantía 90+5",
        desc: "Revisamos cada prenda antes del despacho.",
    },
];

export default function HomeTrustAndLocal() {
    return (
        <section aria-label="Por qué comprar en 90+5 Store" className="py-8 sm:py-14 border-t border-white/[0.08] bg-[#08090d]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">

                {/* Pilares como lista tipográfica: sin íconos ni tarjetas */}
                <dl className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-white/[0.08] border-y border-white/[0.08] mb-10 sm:mb-14">
                    {PILLARS.map((item) => (
                        <div key={item.title} className="py-4 sm:py-6 sm:pr-6">
                            <dt className="text-sm sm:text-base font-extrabold text-white">
                                {item.title}
                            </dt>
                            <dd className="text-sm text-white/80 leading-relaxed mt-1">
                                {item.desc}
                            </dd>
                        </div>
                    ))}
                </dl>

                {/* Pedidos especiales por WhatsApp: una frase potente + acción, sin caja */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6">
                    <div className="max-w-2xl">
                        <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                            ¿Buscas una camiseta difícil de conseguir?
                        </h2>
                        <p className="text-white/80 text-sm sm:text-base mt-2 leading-relaxed">
                            Mándanos una foto de la prenda por WhatsApp. Te ayudamos a cotizarla, conseguir tu talla y personalizarla con dorsal oficial.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                        <a
                            href={`https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=Hola%2090%2B5%20Store%2C%20quisiera%20cotizar%20una%20camiseta%20especial`}
                            onClick={() => {
                                if (typeof window !== "undefined" && window.trackEvent) {
                                    window.trackEvent("whatsapp_click", {
                                        slug: "cotizar-camiseta-especial",
                                        productName: "Cotización Camiseta Especial (Home)",
                                    });
                                }
                            }}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center px-5 py-3 rounded-control bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm transition-colors active:scale-[0.98] text-center"
                        >
                            Escribir por WhatsApp
                        </a>

                        <Link
                            href="/rastreo"
                            className="inline-flex items-center justify-center px-4 py-3 text-white font-bold text-sm underline decoration-white/30 underline-offset-4 hover:decoration-white text-center"
                        >
                            Rastrear pedido
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
