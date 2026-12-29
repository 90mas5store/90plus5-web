'use client';

import ProductImage from '@/components/ProductImage';
import { useBackdropColor } from '@/hooks/useBackdropColor';

interface GallerySlideProps {
    src: string;
    alt: string;
    index: number;
    active: boolean;
    /** Falso mientras la foto principal todavía baja: las demás esperan su turno. */
    ready: boolean;
    scale: number;
    translate: { x: number; y: number };
    isPinching: boolean;
    onLoad?: () => void;
}

/** Una foto de la ficha, siempre completa. Si trae fondo liso, el marco lo continúa hasta los bordes. */
export default function GallerySlide({ src, alt, index, active, ready, scale, translate, isPinching, onLoad }: GallerySlideProps) {
    const visible = index === 0 || active || ready;
    const backdrop = useBackdropColor(src, ready);

    return (
        <div
            className={`absolute inset-0 transition-[opacity,background-color] duration-400 ease-out ${
                active ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
            }`}
            style={{ backgroundColor: backdrop }}
        >
            <div
                className="w-full h-full"
                style={
                    active
                        ? {
                              transform: `scale(${scale}) translate(${translate.x / scale}px, ${translate.y / scale}px)`,
                              transformOrigin: 'center center',
                              transition: isPinching ? 'none' : 'transform 0.2s ease-out',
                              willChange: 'transform',
                          }
                        : undefined
                }
            >
                {visible && (
                    <ProductImage
                        src={src}
                        alt={alt}
                        onLoad={onLoad}
                        width={900}
                        height={1012}
                        priority={index === 0}
                        loading="eager"
                        dataGalleryIdx={index}
                        sizes="(max-width: 768px) 94vw, 600px"
                        className="w-full h-full object-contain object-center"
                    />
                )}
            </div>
        </div>
    );
}
