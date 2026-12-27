import { Suspense } from "react";
import ConectarContent from "./ConectarContent";
import { buildFaqJsonLd, buildStoreFaqs } from "@/lib/config/faqs";
import { getOrderPolicy } from "@/lib/orderPolicySettings";
import { getPublicPaymentInfo } from "@/lib/config/banks.server";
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

export default async function ConectarPage() {
  const faqs = buildStoreFaqs(...(await Promise.all([getPublicPaymentInfo(), getOrderPolicy()])));

  return (
    <>
      {/* 🤖 GEO: FAQPage JSON-LD para ChatGPT, Perplexity, Google AI Overview */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(faqs)) }}
      />
      <Suspense
        fallback={
          <div className="min-h-dvh bg-black text-white flex items-center justify-center">
            Cargando página de contacto...
          </div>
        }
      >
        <ConectarContent faqs={faqs} />
      </Suspense>
    </>
  );
}
