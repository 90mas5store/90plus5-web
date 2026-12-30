import HomeClient from "../components/HomeClient";
import {
    getBestSellersServer,
    getConfigServer,
    getFeaturedServer,
    getLockerScenesServer,
    getNewArrivalsServer,
    hangShirts,
} from "../lib/api-server";
import { formatDateKeyInStoreTz } from "@/lib/analytics/timezone";
import { getMarqueeSettings } from "@/lib/marqueeSettings";
import { getHomeStylesSettings } from "@/lib/homeStylesSettings";
import { FALLBACK_HERO, toLockerScene } from "@/lib/hero/lockerRoom";
import { pickVaried } from "@/lib/products/variety";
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

/** Camisas por fila. */
const GROUP_SIZE = 12;

export default async function Home() {
    const [featured, bestSellers, newArrivals, config, marqueeSettings, stylesSettings] = await Promise.all([
        getFeaturedServer(),
        getBestSellersServer(),
        getNewArrivalsServer(),
        getConfigServer(),
        getMarqueeSettings(),
        getHomeStylesSettings(),
    ]);
    const scenes = await getLockerScenesServer(featured);
    if (scenes.length === 0) scenes.push(toLockerScene(FALLBACK_HERO, await hangShirts(pickVaried(featured, GROUP_SIZE))));

    // «Selección 90+5» sale tal como está en el admin: todas las destacadas, en su puesto.
    // Las demás filas alternan equipos y no repiten lo que ya salió.
    const shown = new Set(featured.map(({ id }) => id));
    const pick = (products: typeof featured) => {
        const picked = pickVaried(products, GROUP_SIZE, 2, shown);
        picked.forEach(({ id }) => shown.add(id));
        return picked;
    };

    return (
        <HomeClient
            scenes={scenes}
            featured={featured}
            bestSellers={pick(bestSellers)}
            newArrivals={pick(newArrivals)}
            leagues={config.ligas}
            categories={config.categorias}
            marqueeSettings={marqueeSettings}
            day={formatDateKeyInStoreTz(new Date())}
            stylesSettings={stylesSettings}
        />
    );
}
