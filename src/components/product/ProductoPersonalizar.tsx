'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from '@/lib/motion';
import { ArrowLeft } from 'lucide-react';
import HeatmapBackground from '@/components/HeatmapBackground';
import { ProductCustomizationSkeleton } from '@/components/skeletons/ProductSkeletons';
import { usePrefetch } from '@/hooks/usePrefetch';
import { useLiveMatches } from '@/hooks/useLiveMatches';
import { Product as LibProduct } from '@/lib/types';
import { CustomizerProduct } from '@/types/productCustomizer';

import { useProductCustomizer } from '@/hooks/useProductCustomizer';
import { useProductGallery } from '@/hooks/useProductGallery';

import ProductGalleryViewer from '@/components/product/ProductGalleryViewer';
import ProductHeaderInfo from '@/components/product/ProductHeaderInfo';
import ProductCustomizerOptions from '@/components/product/ProductCustomizerOptions';
import ProductActionButtons from '@/components/product/ProductActionButtons';
import ProductEditorialFooter from '@/components/product/ProductEditorialFooter';
import StickyMobileBuyBar from '@/components/product/StickyMobileBuyBar';
import RelatedProductsSection from '@/components/product/RelatedProductsSection';
import { trackMetaViewContent } from '@/lib/analytics/metaPixel';
import { isShoeProduct } from '@/lib/utils/shoeSizes';

interface ProductoPersonalizarProps {
    product: CustomizerProduct;
    breadcrumb?: React.ReactNode;
    initialRelated?: LibProduct[];
}

export default function ProductoPersonalizar({
    product,
    breadcrumb,
    initialRelated = [],
}: ProductoPersonalizarProps) {
    const router = useRouter();
    usePrefetch();
    const liveMatches = useLiveMatches();

    // 1️⃣ Hook de Opciones, Precios, Dorsal, Carrito y Compartir
    const {
        producto,
        opciones,
        loading,
        precioOriginalActual,
        versionSeleccionada,
        setVersionSeleccionada,
        setPrecioActual,
        setPrecioOriginalActual,
        tallaSeleccionada,
        setTallaSeleccionada,
        showSizeRecommender,
        setShowSizeRecommender,
        parcheSeleccionado,
        setParcheSeleccionado,
        precioConRecargo,
        quiereDorsal,
        setQuiereDorsal,
        modoDorsal,
        setModoDorsal,
        jugadorSeleccionado,
        setJugadorSeleccionado,
        numeroPersonalizado,
        setNumeroPersonalizado,
        nombrePersonalizado,
        setNombrePersonalizado,
        isAdding,
        copied,
        shareCount,
        handleAddToCart,
        handleShare,
        handleShareWhatsApp,
    } = useProductCustomizer({ product });

    // 2️⃣ Hook de Galería de Imágenes, Zoom y Gestos Táctiles
    const {
        galleryImages,
        activeImageIdx,
        setActiveImageIdx,
        activeImage,
        goToPrev,
        goToNext,
        isHoveringImage,
        lensRef,
        blurRef,
        combinedContainerRef,
        handleZoomMove,
        handleEnter,
        handleLeave,
        imgScale,
        imgTranslate,
        isPinching,
        manualPauseUntilRef,
    } = useProductGallery(product);

    // Scroll to top en montaje
    useEffect(() => {
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
    }, []);

    // 🎯 Meta Pixel: ViewContent tracking para catálogo dinámico y retargeting
    useEffect(() => {
        if (!product?.id) return;
        const initialPrice = product.product_variants?.[0]?.price || 0;
        const teamName = product.teams?.name || product.brands?.name || '';
        const fullName = teamName ? `${teamName} — ${product.name}` : product.name;
        trackMetaViewContent({
            id: product.id,
            name: fullName,
            price: initialPrice,
            currency: 'HNL',
        });
    }, [product?.id]);

    // Partido en vivo (API o manual)
    const liveMatch = product.team_id ? liveMatches[product.team_id] ?? null : null;
    const isLiveManual = !liveMatch && !!product.trending_until && new Date(product.trending_until) > new Date();
    const showLiveBanner = !!liveMatch || isLiveManual;

    const getAuraGlow = (liga: string | undefined) => {
        if (!liga) return 'bg-primary/20';
        const map: Record<string, string> = {
            Barcelona: 'bg-[#004D98]/25',
            'Real Madrid': 'bg-[#A899CA]/15',
            PSG: 'bg-[#004170]/25',
            'Manchester United': 'bg-[#DA291C]/25',
            Olimpia: 'bg-primary/20',
        };
        return map[liga] || 'bg-primary/20';
    };

    const isShoe = isShoeProduct({
        categoryName: product.categories?.name,
        categorySlug: product.categories?.slug,
        productName: product.name,
        availableSizes: (opciones?.tallas || []).map((t) => t.label),
    });

    // Mientras cargan las opciones se muestra el skeleton, pero el HTML del servidor
    // ya lleva el H1 y la descripción reales (los buscadores los leen sin esperar JS).
    if (loading) {
        const seoTeam = product.teams?.name || product.brands?.name || '';
        return (
            <>
                <div className="sr-only">
                    <h1>
                        {seoTeam}
                        {seoTeam && product.name ? ' · ' : ''}
                        {product.name}
                    </h1>
                    {product.description && <p>{product.description}</p>}
                </div>
                <ProductCustomizationSkeleton />
            </>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            style={{ paddingTop: 'calc(var(--header-height, 4.5rem) + 1rem)' }}
            className="min-h-dvh text-white pb-24 px-4 sm:px-6 md:px-8 relative overflow-hidden bg-[#07080b]"
        >
            {/* 🌟 Apple Atmospheric Ambient Glows (§12 Materials & Depth) */}
            <div className={`absolute top-0 left-1/4 -translate-x-1/2 w-[600px] h-[600px] rounded-full blur-[140px] pointer-events-none opacity-40 ${getAuraGlow(producto.liga)}`} />
            <div className="absolute top-1/3 right-0 w-[500px] h-[500px] rounded-full blur-[140px] pointer-events-none opacity-20 bg-primary/25" />
            <div className="absolute bottom-1/4 left-0 w-[450px] h-[450px] rounded-full blur-[150px] pointer-events-none opacity-15 bg-white/10" />

            <HeatmapBackground liga={producto.liga} opacity={0.06} />

            <div className="max-w-7xl mx-auto relative z-10">
                {/* 🧭 Navegación Compacta (1 sola línea limpia sin píldora) */}
                <div className="mb-3 lg:mb-5 flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        aria-label="Regresar"
                        className="inline-flex items-center gap-1.5 py-1 text-white/60 hover:text-white active:scale-95 transition-all cursor-pointer text-xs font-semibold group shrink-0"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                        <span>Volver</span>
                    </button>
                    {breadcrumb && (
                        <>
                            <div className="h-4 w-px bg-white/10 shrink-0" />
                            <div className="overflow-hidden min-w-0">{breadcrumb}</div>
                        </>
                    )}
                </div>

                {/* 🏛️ Proporción Áurea 7 / 5 (Escenario Editorial + Configurador en 1 pantalla) */}
                <div className="relative grid lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 xl:gap-10 items-start">
                    {/* 🖼️ COLUMNA IZQUIERDA (7 cols): Galería Protagonista + Detalles y Sellos */}
                    <div className="relative lg:col-span-7 flex flex-col gap-5">
                        <ProductGalleryViewer
                            galleryImages={galleryImages}
                            activeImageIdx={activeImageIdx}
                            activeImage={activeImage}
                            producto={producto}
                            combinedContainerRef={combinedContainerRef}
                            handleZoomMove={handleZoomMove}
                            handleEnter={handleEnter}
                            handleLeave={handleLeave}
                            goToPrev={goToPrev}
                            goToNext={goToNext}
                            setActiveImageIdx={setActiveImageIdx}
                            lensRef={lensRef}
                            blurRef={blurRef}
                            imgScale={imgScale}
                            imgTranslate={imgTranslate}
                            isPinching={isPinching}
                            isHoveringImage={isHoveringImage}
                            manualPauseUntilRef={manualPauseUntilRef}
                        />

                        {/* Descripción + 3 Sellos de Confianza en PC (equilibra altura y elimina vacío) */}
                        <div className="hidden lg:block">
                            <ProductEditorialFooter
                                descripcion={producto.descripcion}
                                isShoe={isShoe}
                            />
                        </div>
                    </div>

                    {/* ⚙️ COLUMNA DERECHA (5 cols): Ficha Unificada & Configurador Screenshot-Ready */}
                    <div className="relative lg:col-span-5 flex flex-col gap-4 sm:gap-5 p-4 sm:p-6 rounded-2xl sm:rounded-3xl lg:rounded-[2rem] bg-gradient-to-b from-[#13151c]/90 via-[#0e0f14]/90 to-[#090a0d]/90 backdrop-blur-2xl border border-white/[0.08] shadow-[0_20px_60px_rgba(0,0,0,0.6)] overflow-hidden">
                        {/* 🌟 Specular Top Highlight */}
                        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

                        {/* Ambient Subtle Glow */}
                        <div className="absolute -top-24 -right-24 w-60 h-60 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

                        {/* Encabezado Unificado (Móvil y PC en una sola superficie coherente) */}
                        <ProductHeaderInfo
                            producto={producto}
                            precioConRecargo={precioConRecargo}
                            precioOriginalActual={precioOriginalActual}
                            tallaSeleccionada={tallaSeleccionada}
                            liveMatch={liveMatch}
                            showLiveBanner={showLiveBanner}
                        />

                        {/* Selectores de Color, Versión, Talla y Acordeón Compacto de Dorsal/Parches */}
                        <ProductCustomizerOptions
                            producto={producto}
                            productRaw={product}
                            opciones={opciones}
                            versionSeleccionada={versionSeleccionada}
                            setVersionSeleccionada={setVersionSeleccionada}
                            setPrecioActual={setPrecioActual}
                            setPrecioOriginalActual={setPrecioOriginalActual}
                            tallaSeleccionada={tallaSeleccionada}
                            setTallaSeleccionada={setTallaSeleccionada}
                            showSizeRecommender={showSizeRecommender}
                            setShowSizeRecommender={setShowSizeRecommender}
                            parcheSeleccionado={parcheSeleccionado}
                            setParcheSeleccionado={setParcheSeleccionado}
                            quiereDorsal={quiereDorsal}
                            setQuiereDorsal={setQuiereDorsal}
                            modoDorsal={modoDorsal}
                            setModoDorsal={setModoDorsal}
                            jugadorSeleccionado={jugadorSeleccionado}
                            setJugadorSeleccionado={setJugadorSeleccionado}
                            numeroPersonalizado={numeroPersonalizado}
                            setNumeroPersonalizado={setNumeroPersonalizado}
                            nombrePersonalizado={nombrePersonalizado}
                            setNombrePersonalizado={setNombrePersonalizado}
                        />

                        {/* Botón Principal + Compartir */}
                        <ProductActionButtons
                            precioConRecargo={precioConRecargo}
                            isAdding={isAdding}
                            copied={copied}
                            shareCount={shareCount}
                            isShoe={isShoe}
                            onAddToCart={handleAddToCart}
                            onShare={handleShare}
                            onShareWhatsApp={handleShareWhatsApp}
                        />
                    </div>
                </div>

                {/* Descripción + 3 Sellos de Confianza en Móvil (debajo del configurador) */}
                <div className="mt-4 lg:hidden">
                    <ProductEditorialFooter
                        descripcion={producto.descripcion}
                        isShoe={isShoe}
                    />
                </div>

                {/* 🔗 PRODUCTOS RELACIONADOS (Official Apple ProductCard Grid) */}
                <RelatedProductsSection
                    products={initialRelated}
                    onProductClick={() => {}}
                />
            </div>

            {/* 📱 Barra Flotante de Compra Rápida en Móviles */}
            <StickyMobileBuyBar
                producto={producto}
                precioConRecargo={precioConRecargo}
                tallaSeleccionada={tallaSeleccionada}
                isAdding={isAdding}
                onAddToCart={handleAddToCart}
            />
        </motion.div>
    );
}

