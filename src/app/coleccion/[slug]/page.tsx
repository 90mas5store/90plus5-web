import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSpecialBannerCollectionServer } from "@/lib/api-server";
import { SITE_CONFIG } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/buildMetadata";
import { getPublicPaymentInfo } from "@/lib/config/banks.server";
import CollectionClient from "./CollectionClient";

export const revalidate = 60; // ⚡ ISR: revalida cada 60s o vía on-demand revalidate

interface PageProps {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const { banner } = await getSpecialBannerCollectionServer(slug);

    if (!banner) {
        return buildMetadata({
            title: "Colección especial",
            description: "Camisetas y artículos deportivos por encargo.",
            path: `/coleccion/${slug}`,
            noIndex: true,
        });
    }

    const description =
        banner.subtitle ||
        `Descubre la colección especial de ${banner.title} en ${SITE_CONFIG.name} ${SITE_CONFIG.country}. Prendas seleccionadas, personalización y envíos a todo el país.`;

    return buildMetadata({
        title: `${banner.title} · Colección en ${SITE_CONFIG.country}`,
        description,
        path: `/coleccion/${banner.slug || slug}`,
        // Sin medidas inventadas: la imagen del banner no siempre es 1200×630
        images: [
            banner.background_image_url ? { url: banner.background_image_url, alt: banner.title } : null,
            banner.decoration_image_url ? { url: banner.decoration_image_url, alt: banner.title } : null,
        ],
    });
}

export default async function SpecialCollectionPage({ params }: PageProps) {
    const { slug } = await params;
    const { banner, products } = await getSpecialBannerCollectionServer(slug);

    if (!banner) {
        notFound();
    }

    return <CollectionClient banner={banner} products={products} payment={await getPublicPaymentInfo()} />;
}
