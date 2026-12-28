import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config/site";
import { paymentPillarText, type PublicPaymentInfo } from "@/lib/config/paymentCopy";
import { buttonClass } from "@/lib/ui/button";
import { getWhatsappLink } from "@/lib/whatsapp";

export default function CollectionTrustFooter({ payment }: { payment: PublicPaymentInfo }) {
    const pillars = [
        { title: "Envíos", desc: `Entrega en ${SITE_CONFIG.location} y envío a los 18 departamentos.` },
        { title: "Pagos", desc: paymentPillarText(payment) },
        { title: "Nombre y número", desc: "El de tu jugador favorito o el tuyo." },
        { title: "Revisión", desc: "Revisamos cada prenda antes de enviarla y respondemos por defectos de fábrica." },
    ];

    return (
        <section aria-labelledby="collection-trust-title" className="mt-14 sm:mt-20 border-t border-white/[0.08] py-10 sm:py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 id="collection-trust-title" className="sr-only">Por qué comprar en {SITE_CONFIG.name}</h2>
                <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                    {pillars.map(({ title, desc }) => (
                        <div key={title}>
                            <dt className="text-sm font-extrabold text-white">{title}</dt>
                            <dd className="mt-1 text-sm leading-relaxed text-neutral-400">{desc}</dd>
                        </div>
                    ))}
                </dl>

                <div className="mt-10 border-t border-white/[0.08] pt-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="max-w-xl">
                        <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">¿No está la que buscás?</h3>
                        <p className="mt-1 text-sm leading-relaxed text-neutral-300">
                            Mandanos una foto por WhatsApp. Te decimos si podemos traerla, en qué talla y cuánto cuesta.
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                        <a
                            href={getWhatsappLink({ message: `¡Hola ${SITE_CONFIG.name}! Quisiera cotizar una camiseta de esta colección.` })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonClass("primary")}
                        >
                            Consultar por WhatsApp
                        </a>
                        <Link href="/catalogo" className={buttonClass("secondary")}>Ver todo el catálogo</Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
