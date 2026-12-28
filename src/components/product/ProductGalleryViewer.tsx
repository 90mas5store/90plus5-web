'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductImage from '@/components/ProductImage';
import { CustomizerProduct } from '@/types/productCustomizer';

interface ProductGalleryViewerProps {
    galleryImages: string[];
    activeImageIdx: number;
    activeImage: string;
    producto: CustomizerProduct;
    combinedContainerRef: (el: HTMLDivElement | null) => void;
    handleZoomMove: (e: React.MouseEvent | React.TouchEvent) => void;
    handleEnter: () => void;
    handleLeave: () => void;
    goToPrev: () => void;
    goToNext: () => void;
    setActiveImageIdx: (idx: number) => void;
    lensRef: React.RefObject<HTMLDivElement | null>;
    blurRef: React.RefObject<HTMLDivElement | null>;
    imgScale: number;
    imgTranslate: { x: number; y: number };
    isPinching: boolean;
    isHoveringImage: boolean;
    manualPauseUntilRef: React.MutableRefObject<number>;
}

export default function ProductGalleryViewer({
    galleryImages,
    activeImageIdx,
    activeImage,
    producto,
    combinedContainerRef,
    handleZoomMove,
    handleEnter,
    handleLeave,
    goToPrev,
    goToNext,
    setActiveImageIdx,
    lensRef,
    blurRef,
    imgScale,
    imgTranslate,
    isPinching,
    isHoveringImage,
    manualPauseUntilRef,
}: ProductGalleryViewerProps) {
    // Las demás fotos se piden cuando la principal ya se ve: antes competían con ella por la conexión
    const [mainLoaded, setMainLoaded] = useState(false);

    return (
        <div className="relative flex flex-col md:flex-row items-start gap-3 sm:gap-3.5">
            {/* Riel vertical de miniaturas en Desktop */}
            {galleryImages.length > 1 && (
                <div className="hidden md:flex md:flex-col gap-2.5 shrink-0 max-h-[590px] overflow-y-auto scrollbar-hide pr-0.5">
                    {galleryImages.map((imgSrc, idx) => {
                        const isSelected = activeImageIdx === idx;
                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                    setActiveImageIdx(idx);
                                    manualPauseUntilRef.current = Date.now() + 8000;
                                }}
                                className={`relative shrink-0 w-16 h-16 rounded-2xl overflow-hidden border transition-all duration-200 active:scale-95 cursor-pointer ${
                                    isSelected
                                        ? 'border-primary ring-1 ring-primary/50 shadow-[0_4px_16px_rgba(229,9,20,0.35)] opacity-100'
                                        : 'border-white/10 hover:border-white/30 opacity-60 hover:opacity-100'
                                }`}
                                aria-label={`Ver imagen ${idx + 1}`}
                            >
                                {isSelected && (
                                    <div className="absolute inset-x-0 top-0 h-px bg-white/50 z-10 pointer-events-none" />
                                )}
                                <ProductImage
                                    src={imgSrc}
                                    alt={`Vista ${idx + 1}`}
                                    width={64}
                                    height={64}
                                    quality={75}
                                    sizes="64px"
                                    loading="lazy"
                                    className="w-full h-full object-cover bg-black/40"
                                />
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Visor Principal Protagonista: ancho completo en móvil (1:1.05) y escenario 4:4.5 en PC */}
            <div
                className="relative w-full flex-1 aspect-[1/1.05] md:aspect-[4/4.5] max-w-[460px] md:max-w-none md:max-h-[600px] mx-auto rounded-2xl sm:rounded-3xl lg:rounded-[2rem] overflow-hidden border border-white/[0.08] bg-[#0b0c10]/90 shadow-[0_20px_56px_rgba(0,0,0,0.68)] group cursor-crosshair select-none"
                ref={combinedContainerRef}
                onMouseMove={handleZoomMove}
                onMouseEnter={handleEnter}
                onMouseLeave={handleLeave}
                style={{ touchAction: imgScale > 1 ? 'none' : 'pan-y' }}
            >
                {/* Specular Top Highlight */}
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent z-20 pointer-events-none" />

                {/* Imágenes pre-cargadas (sin scale en hover para que la lupa mantenga registro 1:1 exacto) */}
                {galleryImages.map((imgSrc, idx) => (
                    <div
                        key={imgSrc || idx}
                        className={`absolute inset-0 transition-opacity duration-400 ease-out ${
                            activeImageIdx === idx
                                ? 'opacity-100 z-[1]'
                                : 'opacity-0 z-0 pointer-events-none'
                        }`}
                    >
                        <div
                            style={
                                activeImageIdx === idx
                                    ? {
                                          width: '100%',
                                          height: '100%',
                                          transform: `scale(${imgScale}) translate(${imgTranslate.x / imgScale}px, ${imgTranslate.y / imgScale}px)`,
                                          transformOrigin: 'center center',
                                          transition: isPinching ? 'none' : 'transform 0.2s ease-out',
                                          willChange: 'transform',
                                      }
                                    : { width: '100%', height: '100%' }
                            }
                        >
                            {(idx === 0 || idx === activeImageIdx || mainLoaded) && <ProductImage
                                src={imgSrc}
                                alt={idx === 0 ? [producto.equipo, producto.modelo].filter(Boolean).join(' · ') : `Vista ${idx + 1}`}
                                onLoad={idx === 0 ? () => setMainLoaded(true) : undefined}
                                width={900}
                                height={1012}
                                priority={idx === 0}
                                loading="eager"
                                quality={92}
                                dataGalleryIdx={idx}
                                sizes="(max-width: 768px) 94vw, (max-width: 1280px) 52vw, 620px"
                                className="w-full h-full object-cover object-center"
                            />}
                        </div>
                    </div>
                ))}

                {/* Atenuación sutil limpia (sin blur pesado que ensucie el producto de fondo) */}
                <div
                    ref={blurRef}
                    className="absolute inset-0 z-[2] bg-black/15 opacity-0 transition-opacity duration-200 pointer-events-none"
                />

                {/* Lupa Óptica con relación de aspecto nativa preservada */}
                <div
                    ref={lensRef}
                    className="absolute w-44 h-44 md:w-52 md:h-52 rounded-full pointer-events-none border border-white/50 shadow-[0_12px_36px_rgba(0,0,0,0.65)] bg-no-repeat opacity-0 transition-opacity duration-150 z-20 will-change-transform"
                    style={{
                        // La foto original solo hace falta con la lupa abierta
                        backgroundImage: activeImage && isHoveringImage ? `url("${activeImage}")` : undefined,
                    }}
                />

                {/* Contador discreto — solo desktop */}
                {galleryImages.length > 1 && (
                    <div className="absolute top-3 right-3 px-2.5 py-0.5 bg-black/55 backdrop-blur-md rounded-full border border-white/10 text-xs font-mono font-semibold text-white/85 hidden md:flex z-20 pointer-events-none">
                        {activeImageIdx + 1} / {galleryImages.length}
                    </div>
                )}

                {/* Flechas compactas de navegación */}
                {galleryImages.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                goToPrev();
                            }}
                            aria-label="Imagen anterior"
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 md:w-9 md:h-9 rounded-full bg-black/55 backdrop-blur-xl border border-white/15 flex items-center justify-center text-white/85 hover:text-white hover:bg-black/80 transition-all duration-200 opacity-85 md:opacity-0 md:group-hover:opacity-100 active:scale-90 cursor-pointer shadow-lg"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                goToNext();
                            }}
                            aria-label="Imagen siguiente"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 md:w-9 md:h-9 rounded-full bg-black/55 backdrop-blur-xl border border-white/15 flex items-center justify-center text-white/85 hover:text-white hover:bg-black/80 transition-all duration-200 opacity-85 md:opacity-0 md:group-hover:opacity-100 active:scale-90 cursor-pointer shadow-lg"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </>
                )}

                {/* Aviso discreto solo cuando hay zoom táctil activo en móvil */}
                {imgScale > 1 && (
                    <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 bg-black/75 backdrop-blur-md rounded-full border border-white/15 flex md:hidden items-center pointer-events-none shadow-md">
                        <span className="text-xs text-white/85 font-medium tracking-tight whitespace-nowrap">
                            Doble toque para salir del zoom
                        </span>
                    </div>
                )}

                {/* Indicadores de puntos en móvil */}
                {galleryImages.length > 1 && (
                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 px-2 py-1 rounded-full bg-black/55 backdrop-blur-xl border border-white/10 flex md:hidden gap-1.5 shadow-md">
                        {galleryImages.map((_, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveImageIdx(idx);
                                    manualPauseUntilRef.current = Date.now() + 8000;
                                }}
                                aria-label={`Imagen ${idx + 1}`}
                                className={`rounded-full transition-all duration-300 ${
                                    activeImageIdx === idx
                                        ? 'w-4 h-1.5 bg-white'
                                        : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/60'
                                }`}
                            />
                        ))}
                    </div>
                )}

                {/* Línea sutil de avance automático */}
                {galleryImages.length > 1 && !isHoveringImage && (
                    <div className="absolute bottom-0 left-0 w-full h-[1.5px] bg-white/[0.08] z-20">
                        <div
                            key={activeImageIdx}
                            className="h-full bg-primary/60"
                            style={{
                                animation: 'gallery-progress 5s linear infinite',
                            }}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
