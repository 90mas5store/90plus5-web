"use client";

import { useState } from "react";
import {
    ShieldCheck,
    Sparkles,
    Plane,
    Trophy,
    MessageCircle,
    ChevronDown,
    HelpCircle,
    CheckCircle2,
} from "lucide-react";
import { BUSINESS_LOGIC } from "@/lib/constants";
import { buttonClass } from "@/lib/ui/button";
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { formatFreeZones, formatLeadTime } from '@/lib/config/orderPolicy';

export default function TrackingInfoGuide() {
    const policy = useOrderPolicy();
    const freeZones = formatFreeZones(policy);
    const [openFaq, setOpenFaq] = useState<number | null>(null);
    const whatsappNumber = BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER;

    const steps = [
        {
            step: "01",
            icon: ShieldCheck,
            title: "Fichaje & Anticipo",
            desc: "Validamos tu comprobante de anticipo para poner tu pedido en marcha.",
        },
        {
            step: "02",
            icon: Sparkles,
            title: "Confección & Dorsal",
            desc: "Mandamos a fabricar la camiseta con corte, parches de competición y dorsal personalizado.",
        },
        {
            step: "03",
            icon: Plane,
            title: "Vuelo a Honduras",
            desc: "Tu paquete viaja hasta nuestra sede en Tegucigalpa.",
        },
        {
            step: "04",
            icon: Trophy,
            title: "Inspección & Entrega",
            desc: "Verificamos calidad y entregamos localmente o enviamos a todo el país por mensajería nacional.",
        },
    ];

    const faqs = [
        {
            q: "¿Dónde encuentro mi código o ID de pedido?",
            a: "Al confirmar tu compra enviamos un correo con tu ID de pedido (ej: A0EEBC99). Si no aparece en tu bandeja principal, revisa Spam o escríbenos por WhatsApp.",
        },
        {
            q: "¿Cuánto tiempo tarda en llegar mi camiseta?",
            a: `Al tratarse de prendas importadas y personalizadas bajo pedido, el tiempo habitual es de ${formatLeadTime(policy)} desde la confirmación del anticipo. Te avisamos por correo en cada etapa.`,
        },
        {
            q: "¿Puedo abonar o cancelar el saldo antes de que llegue?",
            a: "¡Sí! Puedes hacer abonos o liquidar el saldo pendiente incluso mientras tu pedido viene en tránsito. Al quedar 100% saldado, sale directo hacia ti en cuanto arriba a Honduras.",
        },
        {
            q: "¿Realizan envíos a todo Honduras?",
            a: `¡Sí! ${freeZones ? `En ${freeZones} coordinamos entregas locales con envío gratis y al resto de` : "Enviamos a"} los 18 departamentos ${freeZones ? "enviamos " : ""}por mensajería nacional.`,
        },
    ];

    return (
        <div className="w-full max-w-4xl mx-auto space-y-8 sm:space-y-12 mt-8 sm:mt-12">
            {/* Infografía de 4 Fases — horizontal compacta en móvil, grid 4 cols en desktop */}
            <div>
                <div className="text-center max-w-xl mx-auto mb-5 sm:mb-8">
                    <span className="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-widest text-primary block mb-1.5">
                        Etapas del pedido
                    </span>
                    <h3 className="text-lg sm:text-2xl font-black text-white tracking-tight">
                        ¿Cómo funciona el viaje de tu camiseta?
                    </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                    {steps.map((st, idx) => {
                        const Icon = st.icon;
                        return (
                            <div
                                key={idx}
                                className="relative p-3.5 sm:p-5 rounded-2xl bg-[#0a0c10]/80 border border-white/[0.07] hover:border-white/15 transition-colors flex sm:flex-col items-start gap-3 sm:gap-0 sm:justify-between overflow-hidden"
                            >
                                <div className="hidden sm:block absolute top-0 right-0 p-3 text-2xl font-black font-mono text-white/[0.05] pointer-events-none">
                                    {st.step}
                                </div>

                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 sm:mb-3">
                                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5 mb-0.5 sm:mb-1.5">
                                        <span className="sm:hidden text-[10px] font-mono font-bold text-primary">
                                            {st.step}
                                        </span>
                                        <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                                            {st.title}
                                        </h4>
                                    </div>
                                    <p className="text-[11px] sm:text-xs text-white/55 leading-relaxed">
                                        {st.desc}
                                    </p>
                                </div>

                                <div className="hidden sm:flex mt-4 pt-3 border-t border-white/[0.05] w-full items-center gap-1.5 text-[10px] font-bold text-white/40">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                    <span>Garantía por defecto de fábrica</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Preguntas Frecuentes */}
            <div className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/80 border border-white/[0.08] p-4 sm:p-7 backdrop-blur-xl relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

                <div className="flex items-center gap-2.5 mb-4 sm:mb-5">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                        <HelpCircle className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm sm:text-lg font-extrabold text-white">
                            Preguntas Frecuentes
                        </h3>
                        <p className="text-[11px] sm:text-xs text-white/50">
                            Entregas, tiempos y abonos
                        </p>
                    </div>
                </div>

                <div className="space-y-2">
                    {faqs.map((faq, idx) => {
                        const isOpen = openFaq === idx;
                        return (
                            <div
                                key={idx}
                                className="rounded-xl border border-white/[0.06] bg-black/35 overflow-hidden transition-colors"
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                                    className="w-full flex items-center justify-between px-3.5 py-3.5 sm:p-4 text-left gap-3 hover:bg-white/[0.02] active:bg-white/[0.04] transition-colors"
                                >
                                    <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                                        {faq.q}
                                    </span>
                                    <ChevronDown
                                        className={`w-4 h-4 text-white/50 shrink-0 transition-transform duration-200 ${
                                            isOpen ? "rotate-180 text-primary" : ""
                                        }`}
                                    />
                                </button>

                                {isOpen && (
                                    <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-1 text-xs text-white/65 leading-relaxed border-t border-white/[0.04]">
                                        {faq.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Banner WhatsApp full-width cómodo en móvil */}
            <div className="rounded-2xl sm:rounded-3xl border border-emerald-500/20 bg-gradient-to-r from-emerald-950/40 via-[#0a1510] to-[#0a1215] p-5 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 relative overflow-hidden">
                <div className="max-w-xl text-center md:text-left relative z-10">
                    <div className="inline-flex items-center gap-1.5 text-emerald-400 text-[11px] font-bold uppercase tracking-wider mb-1.5">
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Ayuda con tu pedido</span>
                    </div>
                    <h4 className="text-base sm:text-xl font-black text-white tracking-tight">
                        ¿No encuentras tu ID o necesitas ayuda?
                    </h4>
                    <p className="text-white/65 text-xs sm:text-sm mt-1 leading-relaxed">
                        Escríbenos por WhatsApp con tu nombre o teléfono y buscamos tu pedido.
                    </p>
                </div>

                <a
                    href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                        "Hola 90+5 Store, necesito ayuda para rastrear mi pedido."
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass('primary', 'md', 'w-full md:w-auto shrink-0')}
                >
                    <MessageCircle className="w-4 h-4 fill-black" />
                    <span>Hablar por WhatsApp</span>
                </a>
            </div>
        </div>
    );
}
