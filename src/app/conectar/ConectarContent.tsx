"use client";

import { useEffect } from "react";
import { FileText, Lock, Mail, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import GeoFAQSection from "@/components/GeoFAQSection";
import { CONTACT, SITE_CONFIG } from "@/lib/config/site";
import type { FaqItem } from "@/lib/config/faqs";
import { getWhatsappLink } from "@/lib/whatsapp";
import { buttonClass } from "@/lib/ui/button";
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { formatLeadTime } from '@/lib/config/orderPolicy';

export default function ContactoPage({ faqs }: { faqs: FaqItem[] }) {
  const policy = useOrderPolicy();
  const searchParams = useSearchParams();

  // 🔦 Efecto de highlight al llegar con hash (#faq, #privacidad, etc.)
  useEffect(() => {
    const hash = window.location.hash?.replace("#", "");
    if (hash) {
      const section = document.getElementById(hash);
      if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "center" });

        // ✨ Highlight temporal
        section.classList.add("highlight-section");
        setTimeout(() => {
          section.classList.remove("highlight-section");
        }, 1200);
      }
    }
  }, [searchParams]);

  return (
    <div className="min-h-dvh bg-black text-white relative overflow-hidden font-satoshi">
      {/* AURA */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(229,9,20,0.15),transparent_60%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.08),transparent_70%)] pointer-events-none" />

      {/* CONTACTO */}
      <section
        id="contacto"
        className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-24"
      >
        <h1
          className="animate-enter text-4xl sm:text-5xl font-extrabold mb-4"
        >
          Hablemos
        </h1>
        <p
          className="animate-enter text-gray-300 max-w-xl leading-relaxed"
        >
          Traemos camisetas de fútbol por encargo para quien no encuentra su equipo, versión o talla en Honduras. Operamos <strong>100% online bajo pedido</strong> (llegada estimada en <strong>{formatLeadTime(policy)}</strong>). No contamos con tienda física ni manejamos stock para venta inmediata, así que buscamos el modelo y la talla que nos pidas. Sede operativa en <span className="text-[#E50914] font-semibold">{SITE_CONFIG.location}</span> con entregas locales y envíos a todo Honduras.
          <br />
          ¿Querés encargar tu camiseta favorita o tenés dudas de tallas? Escribinos por WhatsApp y te respondemos antes de que pagues nada.
        </p>

        {/* DATOS */}
        <div className="mt-10 flex flex-col sm:flex-row sm:justify-center gap-8 text-gray-300">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-[#E50914]" />
            <span>{CONTACT.email}</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-[#E50914]" />
            <span>{CONTACT.phoneDisplay}</span>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-[#E50914]" />
            <span>{SITE_CONFIG.location}</span>
          </div>
        </div>

        {/* WHATSAPP */}
        <a
          href={getWhatsappLink({ message: "¡Hola! Quiero hacer una consulta sobre un producto bajo pedido." })}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass('primary', 'md', 'mt-10')}
        >
          <MessageCircle className="w-5 h-5" />
          Enviar mensaje por WhatsApp
        </a>
      </section>

      {/* INFORMACIÓN LEGAL */}
      <section
        className="relative z-10 px-6 sm:px-16 py-16 border-t border-white/10 bg-black/40 backdrop-blur-sm"
      >
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold mb-8 text-white/90 text-center">
            Centro de Información
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Link
              href="/legal/envios"
              className="group bg-[#111] border border-white/10 hover:border-[#E50914] p-6 rounded-2xl transition-all hover:-translate-y-1 block"
            >
              <Truck className="w-5 h-5 text-[#E50914] mb-3" aria-hidden="true" />
              <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#E50914] transition-colors">
                Envíos y Entregas
              </h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Entregas en Tegucigalpa y envíos nacionales a los 18 departamentos de Honduras.
              </p>
            </Link>

            <Link
              href="/legal/terminos"
              className="group bg-[#111] border border-white/10 hover:border-[#E50914] p-6 rounded-2xl transition-all hover:-translate-y-1 block"
            >
              <FileText className="w-5 h-5 text-[#E50914] mb-3" aria-hidden="true" />
              <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#E50914] transition-colors">
                Términos y Pedidos
              </h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Pedidos bajo encargo ({formatLeadTime(policy)}), sin stock inmediato, anticipo {policy.depositPercent}% y garantías.
              </p>
            </Link>

            <Link
              href="/legal/privacidad"
              className="group bg-[#111] border border-white/10 hover:border-[#E50914] p-6 rounded-2xl transition-all hover:-translate-y-1 block"
            >
              <Lock className="w-5 h-5 text-[#E50914] mb-3" aria-hidden="true" />
              <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#E50914] transition-colors">
                Privacidad de Datos
              </h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Cómo protegemos tu información y datos personales.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <div
        id="faq"
        className="relative z-10 border-t border-white/10 bg-black/60 backdrop-blur-sm"
      >
        <GeoFAQSection faqs={faqs} />
      </div>

      {/* FOOTER SIMPLE */}
      <footer className="text-center py-8 text-gray-500 text-sm border-t border-white/10">
        © {new Date().getFullYear()} 90+5 Store · Tegucigalpa, Honduras
      </footer>

      {/* ✨ Estilo para highlight */}
      <style jsx global>{`
        .highlight-section {
          box-shadow: 0 0 25px rgba(229, 9, 20, 0.6);
          transition: box-shadow 0.8s ease-in-out;
        }
      `}</style>
    </div>
  );
}
