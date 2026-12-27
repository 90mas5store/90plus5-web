import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/lib/config/faqs";

/** Preguntas frecuentes visibles. El contenido y su JSON-LD viven en `@/lib/config/faqs`. */
export default function GeoFAQSection({ faqs }: { faqs: FaqItem[] }) {
    return (
        <section
            aria-labelledby="faq-heading"
            className="w-full max-w-3xl mx-auto px-4 py-12 md:py-16"
        >
            <h2
                id="faq-heading"
                className="text-xl md:text-2xl font-extrabold text-white text-center mb-2 tracking-tight"
            >
                Preguntas frecuentes
            </h2>
            <p className="text-center text-gray-500 text-sm mb-8">
                Pedidos, pagos, envíos y tallas
            </p>

            <div className="space-y-2">
                {faqs.map(({ question, answer }, i) => (
                    <details
                        key={i}
                        className="group border border-white/8 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
                    >
                        <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none select-none">
                            <span className="text-sm font-semibold text-gray-200 leading-snug">
                                {question}
                            </span>
                            {/* Chevron */}
                            <span className="shrink-0 w-5 h-5 flex items-center justify-center rounded-full border border-white/10 text-gray-500 group-open:rotate-180 transition-transform duration-200">
                                <ChevronDown className="w-3 h-3" aria-hidden="true" />
                            </span>
                        </summary>
                        <div className="px-5 pb-4">
                            <p className="text-sm text-gray-400 leading-relaxed">{answer}</p>
                        </div>
                    </details>
                ))}
            </div>
        </section>
    );
}
