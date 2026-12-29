import { Suspense } from "react";
import NavigationProgress from "@/components/ui/NavigationProgress";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { CartProvider } from "../context/CartContext";
import HeaderWrapper from "../components/HeaderWrapper";
import ClientLayout from "./ClientLayout";
import AnalyticsWrapper from "../components/AnalyticsWrapper";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import VisitCounter from "@/components/analytics/VisitCounter";
import AnalyticsExclusionHandler from "@/components/analytics/AnalyticsExclusionHandler";
import ClarityScript from "@/components/analytics/ClarityScript";
import VercelAnalyticsWrapper from "@/components/analytics/VercelAnalyticsWrapper";
import { Metadata, Viewport } from "next";
import { MotionProvider } from "@/lib/motion";
import { SITE_URL, SITE_CONFIG, CONTACT, SOCIAL_LINKS, SEO } from "@/lib/config/site";
import { buildValueProposition } from "@/lib/config/orderPolicy";
import { getOrderPolicy } from "@/lib/orderPolicySettings";
import { getFooterData } from "@/lib/footerData";
import { getSocialSettings } from "@/lib/socialSettings";
import { getActiveNetworks } from "@/lib/config/socialLinks";
import { SocialSettingsProvider } from "@/context/SocialSettingsContext";
import { OrderPolicyProvider } from "@/context/OrderPolicyContext";
import { buildMetadata } from "@/lib/seo/buildMetadata";
import dynamic from "next/dynamic";

const CartDrawer = dynamic(() => import("../components/cart/CartDrawer"), { ssr: false });
const CookieConsent = dynamic(() => import("@/components/CookieConsent"), { ssr: false });

// 🧠 Fuente local Satoshi
const satoshi = localFont({
    src: [
        { path: "../fonts/Satoshi-Regular.woff2", weight: "400", style: "normal" },
        { path: "../fonts/Satoshi-Medium.woff2", weight: "500", style: "normal" },
        { path: "../fonts/Satoshi-Bold.woff2", weight: "700", style: "normal" },
        { path: "../fonts/Satoshi-Black.woff2", weight: "900", style: "normal" },
    ],
    variable: "--font-satoshi",
    display: "swap",
    // Sin precarga: en un teléfono con mala señal le quitaban paso a los estilos y a la primera foto
    preload: false,
});

// 🧾 Metadata global
export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: SEO.homeTitle,
        template: `%s | ${SITE_CONFIG.name}`,
    },
    description: SEO.homeDescription,
    applicationName: SITE_CONFIG.name,
    authors: [{ name: SITE_CONFIG.name, url: SITE_URL }],
    keywords: [
        "tiendas deportivas en honduras",
        "tienda deportiva tegucigalpa",
        "tienda deportiva honduras",
        "tienda deportiva online honduras",
        "camisetas de fútbol honduras",
        "camisetas de futbol tegucigalpa",
        "comprar camisetas futbol honduras",
        "camisetas versión jugador honduras",
        "ropa deportiva honduras",
        "uniformes de futbol honduras",
        "envios a toda honduras",
        "envios nacionales honduras",
        "liga nacional honduras",
        "olimpia",
        "motagua",
        "real madrid honduras",
        "barcelona honduras",
        "tienda 90 mas 5"
    ],
    referrer: "origin-when-cross-origin",
    icons: {
        icon: "/logo.svg",
        apple: "/apple-touch-icon.png",
        shortcut: "/logo.svg",
    },
    manifest: "/manifest.json",
    // Open Graph / Twitter por defecto (cada página pública los redefine con buildMetadata)
    openGraph: buildMetadata({ title: SEO.homeTitle, description: SEO.homeDescription, path: "/" }).openGraph,
    twitter: buildMetadata({ title: SEO.homeTitle, description: SEO.homeDescription, path: "/" }).twitter,
    verification: {
        google: SEO.googleVerification,
    },
    category: "ecommerce",
};

export const viewport: Viewport = {
    themeColor: SEO.themeColor,
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
};

// 🧱 Layout base (Server Component)
export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const [policy, social, footer] = await Promise.all([getOrderPolicy(), getSocialSettings(), getFooterData()]);
    const valueProposition = buildValueProposition(policy);

    return (
        <html lang="es" className={`dark ${satoshi.variable} ${satoshi.className}`}>
            <head>

                {/* Preconnect optimizado — crossOrigin para fetch API + imágenes desde mismo origen */}
                {process.env.NEXT_PUBLIC_SUPABASE_URL && (
                    <>
                        <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />
                        <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />
                    </>
                )}

                {/* 🧠 JSON-LD: OnlineStore. Tienda sin local: no se declara como negocio físico (Store/LocalBusiness) */}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "OnlineStore",
                            "@id": `${SITE_URL}/#store`,
                            "name": SITE_CONFIG.name,
                            "alternateName": ["90mas5 Store", "90mas5", "90+5", "Noventa más Cinco Store"],
                            "description": `${valueProposition} Operación 100% digital desde ${SITE_CONFIG.location}, sin tienda física ni stock para venta inmediata. Anticipo del ${policy.depositPercent}% y atención por WhatsApp.`,
                            "url": SITE_URL,
                            "telephone": CONTACT.phone,
                            "email": CONTACT.email,
                            "image": `${SITE_URL}${SEO.defaultOgImage}`,
                            "logo": {
                                "@type": "ImageObject",
                                "url": `${SITE_URL}/logo-512.png`,
                                "width": 512,
                                "height": 512
                            },
                            "foundingDate": SITE_CONFIG.foundingDate,
                            "contactPoint": {
                                "@type": "ContactPoint",
                                "telephone": CONTACT.phone,
                                "contactType": "customer service",
                                "availableLanguage": "Spanish",
                                "areaServed": "HN"
                            },
                            "knowsAbout": [
                                "Tiendas deportivas en Honduras",
                                "Tienda deportiva en Tegucigalpa",
                                "Camisas y camisetas de fútbol en Honduras",
                                "Camisetas versión jugador",
                                "Uniformes de fútbol personalizados",
                                "Ropa deportiva en Honduras",
                                "Envíos a toda Honduras",
                                "Envíos Nacionales Honduras"
                            ],
                            "address": {
                                "@type": "PostalAddress",
                                "addressLocality": "Tegucigalpa",
                                "addressRegion": "Francisco Morazán",
                                "addressCountry": "HN"
                            },
                            "areaServed": [
                                { "@type": "City", "name": "Tegucigalpa" },
                                { "@type": "City", "name": "San Pedro Sula" },
                                { "@type": "City", "name": "La Ceiba" },
                                { "@type": "City", "name": "Comayagua" },
                                { "@type": "City", "name": "Choluteca" },
                                { "@type": "City", "name": "El Progreso" },
                                { "@type": "City", "name": "Santa Bárbara" },
                                { "@type": "City", "name": "Danlí" },
                                { "@type": "City", "name": "Juticalpa" },
                                { "@type": "City", "name": "Roatán" },
                                { "@type": "City", "name": "Siguatepeque" },
                                { "@type": "City", "name": "Puerto Cortés" },
                                { "@type": "City", "name": "Santa Rosa de Copán" },
                                { "@type": "Country", "name": "Honduras" }
                            ],
                            "hasOfferCatalog": {
                                "@type": "OfferCatalog",
                                "name": "Camisetas de Fútbol y Ropa Deportiva",
                                "description": "Catálogo completo de equipaciones deportivas. Real Madrid, Barcelona, Olimpia, Motagua, Bayern Munich, Liga Hondubet, Premier League, Selecciones y Colección Retro.",
                                "itemListElement": [
                                    { "@type": "ListItem", "position": 1, "name": "Camisetas versión jugador" },
                                    { "@type": "ListItem", "position": 2, "name": "Camisetas versión aficionado con escudos bordados" },
                                    { "@type": "ListItem", "position": 3, "name": "Equipaciones de la Liga Hondubet" },
                                    { "@type": "ListItem", "position": 4, "name": "Camisetas de selecciones nacionales" },
                                    { "@type": "ListItem", "position": 5, "name": "Camisetas Retro y Clásicos del Fútbol" },
                                    { "@type": "ListItem", "position": 6, "name": "Personalización con tipografía de jugadores o nombre propio" }
                                ]
                            },
                            "sameAs": [
                                ...getActiveNetworks(social).map(({ href }) => href),
                                SOCIAL_LINKS.whatsapp
                            ]
                        })
                    }}
                />
                {/* 🧠 JSON-LD: WebSite + SearchAction */}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "WebSite",
                            "publisher": { "@id": `${SITE_URL}/#store` },
                            "url": SITE_URL,
                            "name": SITE_CONFIG.name,
                            "description": valueProposition,
                            "potentialAction": {
                                "@type": "SearchAction",
                                "target": {
                                    "@type": "EntryPoint",
                                    "urlTemplate": `${SITE_URL}/catalogo?query={search_term_string}`
                                },
                                "query-input": "required name=search_term_string"
                            }
                        })
                    }}
                />
                {/* (SiteNavigationElement eliminado: tenía categorías escritas a mano que ya no existen) */}
                {/* ⚡ Optimización de conexiones a CDNs (el preconnect a Supabase ya sale de la variable de entorno arriba) */}
                <link rel="dns-prefetch" href="https://a.espncdn.com" />
            </head>
            <body className="bg-background text-textLight antialiased relative overflow-x-hidden">
                {/* 💫 Overlay global */}
                <div className="fixed inset-0 -z-10 bg-gradient-to-b from-primary/10 via-background/90 to-black/95 pointer-events-none" />
                <div className="fixed inset-0 -z-[9] bg-black/40 pointer-events-none" />

                <a
                    href="#contenido"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[210] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-extrabold focus:text-black"
                >
                    Saltar al contenido
                </a>

                <Suspense fallback={null}>
                    <NavigationProgress />
                </Suspense>

                <AnalyticsWrapper />

                    <OrderPolicyProvider policy={policy}>
                    <SocialSettingsProvider settings={social}>
                    <CartProvider>
                        <MotionProvider>
                            <ClientLayout footer={footer}>
                                <HeaderWrapper />
                                <CartDrawer />
                                <main id="contenido" tabIndex={-1} className="outline-none pt-0 min-h-dvh pb-[calc(4rem_+_env(safe-area-inset-bottom))] md:pb-0">{children}</main>
                            </ClientLayout>
                        </MotionProvider>
                    </CartProvider>
                    </SocialSettingsProvider>
                    </OrderPolicyProvider>

                {/* 🎉 Toaster global de notificaciones */}
                <Toaster
                    position="top-right"
                    toastOptions={{
                        className: "text-sm font-medium",
                        duration: 4000,
                        style: {
                            background: "#0A0A0A",
                            color: "#fff",
                            border: "1px solid rgba(229,9,20,0.3)",
                            fontFamily: "Satoshi, sans-serif",
                            padding: "12px 16px",
                            boxShadow: "0 2px 12px rgba(0,0,0,0.3)",
                        },
                        success: {
                            iconTheme: {
                                primary: "#E50914",
                                secondary: "#fff",
                            },
                        },
                        error: {
                            style: {
                                border: "1px solid rgba(255,50,50,0.4)",
                            },
                        },
                    }}
                />
                <Suspense fallback={null}>
                    <AnalyticsExclusionHandler />
                </Suspense>
                <CookieConsent />
                <Suspense fallback={null}>
                    <AnalyticsTracker />
                </Suspense>
                <VisitCounter />
                <ClarityScript />
                <VercelAnalyticsWrapper />
            </body>
        </html>
    );
}