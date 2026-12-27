import HomeClient from "../components/HomeClient";
import {
    getBannersServer,
    getFeaturedServer,
    getBestSellersServer,
    getNewArrivalsServer,
    getOnSaleServer,
    getSpecialBannersServer,
    getConfigServer
} from "../lib/api-server";
import { getHeroShowcaseSettings } from "@/lib/heroSettings";
import { getMarqueeSettings } from "@/lib/marqueeSettings";
import { getHomeStylesSettings } from "@/lib/homeStylesSettings";
import { getPublicPaymentInfo } from "@/lib/config/banks.server";
import { Metadata } from "next";
import { SEO } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/buildMetadata";

// 🚀 Optimización: Revalidación cada hora (ISR)
export const revalidate = 3600;

const homeMetadata = buildMetadata({
    title: SEO.homeTitle,
    description: SEO.homeDescription,
    path: "/",
});

export const metadata: Metadata = {
    ...homeMetadata,
    // La portada ya incluye la marca al inicio: no aplicar el template "| 90+5 Store"
    title: { absolute: SEO.homeTitle },
};

export default async function Home() {
    // 🚀 Cargar datos en PARALELO desde el servidor
    const [
        featuredData,
        bestSellersData,
        newArrivalsData,
        onSaleData,
        bannersData,
        specialBannersData,
        configData,
        heroShowcaseData,
        marqueeSettingsData,
        homeStylesData,
        payment,
    ] = await Promise.all([
        getFeaturedServer(),
        getBestSellersServer(),
        getNewArrivalsServer(),
        getOnSaleServer(),
        getBannersServer(),
        getSpecialBannersServer(),
        getConfigServer(),
        getHeroShowcaseSettings(),
        getMarqueeSettings(),
        getHomeStylesSettings(),
        getPublicPaymentInfo(),
    ]);

    return (
        <HomeClient
            initialDestacados={featuredData || []}
            initialBestSellers={bestSellersData || []}
            initialNewArrivals={newArrivalsData || []}
            initialOnSale={onSaleData || []}
            initialBanners={bannersData || []}
            initialSpecialBanners={specialBannersData || []}
            initialLigas={configData?.ligas || []}
            initialCategorias={configData?.categorias || []}
            initialHeroSettings={heroShowcaseData}
            initialMarqueeSettings={marqueeSettingsData}
            initialStylesSettings={homeStylesData}
            payment={payment}
        />
    );
}
