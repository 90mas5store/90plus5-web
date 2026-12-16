import { Suspense } from "react";
import ConectarContent from "./ConectarContent";
import { faqJsonLd } from "@/components/GeoFAQSection";
import { Metadata } from "next";
import { SITE_CONFIG, CONTACT } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/buildMetadata";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export const metadata: Metadata = buildMetadata({
  title: "Conectar y preguntas frecuentes",
  description: `Atención personalizada 1 a 1 por WhatsApp (${CONTACT.phoneDisplay}). Preguntas frecuentes sobre pedidos bajo encargo, envíos a todo ${SITE_CONFIG.country} y métodos de pago.`,
  path: "/conectar",
});

export default function ConectarPage() {
  return (
    <>
      {/* 🤖 GEO: FAQPage JSON-LD para ChatGPT, Perplexity, Google AI Overview */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Suspense
        fallback={
          <div className="min-h-dvh bg-black text-white flex items-center justify-center">
            Cargando página de contacto...
          </div>
        }
      >
        <ConectarContent />
      </Suspense>
    </>
  );
}
