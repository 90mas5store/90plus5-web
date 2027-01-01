import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CollectionGrid from "@/components/collection/CollectionGrid";
import CollectionHero from "@/components/collection/CollectionHero";
import CollectionTrustFooter from "@/components/collection/CollectionTrustFooter";
import { getCollectionSlugsServer, getSpecialBannerCollectionServer } from "@/lib/api-server";
import { getPublicPaymentInfo } from "@/lib/config/banks.server";
import { SITE_CONFIG } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/buildMetadata";
import { capitalizeTitle } from "@/lib/text/titleCase";

export const revalidate = 3600;

interface PageProps {
    params: Promise<{ slug: string }>;
}

/** Las colecciones activas quedan listas de antemano; las demás se guardan con la primera visita. */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
    return (await getCollectionSlugsServer()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const { banner } = await getSpecialBannerCollectionServer(slug);
    if (!banner) notFound();

    const title = capitalizeTitle(banner.title);
    return buildMetadata({
        title: `${title} · Colección en ${SITE_CONFIG.country}`,
        description:
            banner.subtitle ||
            `Mirá la colección ${title} en ${SITE_CONFIG.name} ${SITE_CONFIG.country}. Prendas seleccionadas, personalización y envíos a todo el país.`,
        path: `/coleccion/${banner.slug || slug}`,
        // Sin medidas inventadas: la imagen del banner no siempre es 1200×630
        images: [banner.background_image_url, banner.decoration_image_url].map((url) => (url ? { url, alt: title } : null)),
    });
}

export default async function CollectionPage({ params }: PageProps) {
    const { slug } = await params;
    const [{ banner, products }, payment] = await Promise.all([
        getSpecialBannerCollectionServer(slug),
        getPublicPaymentInfo(),
    ]);
    if (!banner) notFound();

    return (
        <div className="min-h-screen bg-[#07080a] text-white" style={{ paddingTop: "var(--header-height, 4.5rem)" }}>
            <CollectionHero banner={banner} totalProducts={products.length} />
            <section aria-label="Prendas de la colección" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
                <CollectionGrid products={products} />
            </section>
            <CollectionTrustFooter payment={payment} />
        </div>
    );
}
