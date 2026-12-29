"use client";

import type { Category, League, Product } from "@/lib/types";
import type { MarqueeBarSettings } from "@/lib/config/marquee";
import type { HomeStylesSettings } from "@/lib/homeStylesSettings";
import type { LockerRoomScene } from "@/lib/hero/lockerRoom";
import { SEO } from "@/lib/config/site";

import HomeTrustBar from "./home/HomeTrustBar";
import HomeHero from "./home/HomeHero";
import HomeLeagueNav from "./home/HomeLeagueNav";
import HomeProductGroup from "./home/HomeProductGroup";
import HomeHowItWorks from "./home/HomeHowItWorks";
import MatchdayLiveSection from "./home/MatchdayLiveSection";
import HomeVersions from "./home/HomeVersions";
import HomeSpecialOrder from "./home/HomeSpecialOrder";
import SocialBand from "./social/SocialBand";

interface HomeClientProps {
    scenes: LockerRoomScene[];
    featured: Product[];
    bestSellers: Product[];
    newArrivals: Product[];
    leagues: League[];
    categories: Category[];
    marqueeSettings: MarqueeBarSettings;
    /** Día de Honduras al armar la página. */
    day: string;
    stylesSettings?: HomeStylesSettings;
}

export default function HomeClient({ scenes, featured, bestSellers, newArrivals, leagues, categories, marqueeSettings, day, stylesSettings }: HomeClientProps) {
    return (
        <div className="bg-[#07080a] text-white min-h-dvh relative overflow-hidden selection:bg-primary selection:text-white">
            <h1 className="sr-only">{SEO.homeH1}</h1>
            <HomeTrustBar settings={marqueeSettings} day={day} />
            <HomeHero scenes={scenes} />
            <HomeLeagueNav ligas={leagues} categorias={categories} />
            <HomeProductGroup title="Selección 90+5" products={featured} href="/catalogo" linkText="Ver todas" />
            <HomeProductGroup title="Las más pedidas" products={bestSellers} href="/catalogo?orden=top_sellers" linkText="Ver más" />
            <HomeHowItWorks />
            <MatchdayLiveSection />
            <HomeProductGroup title="Recién llegadas" products={newArrivals} href="/catalogo?orden=newest" linkText="Ver más" />
            <HomeVersions settings={stylesSettings} />
            <HomeSpecialOrder />
            <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 sm:pb-12">
                <SocialBand />
            </div>
        </div>
    );
}
