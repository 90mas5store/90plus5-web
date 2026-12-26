'use client';

import Image from "next/image";
import { useState, memo } from "react";
import { ImageIcon } from "lucide-react";

type ProductImageProps = {
  src?: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  /** Calidad de la imagen (1-100) */
  quality?: number;
  /** Atributo sizes para optimización de responsive */
  sizes?: string;
  /** Mostrar skeleton mientras carga */
  showSkeleton?: boolean;
  /** Callback cuando la imagen carga */
  onLoad?: () => void;
  /** Comportamiento de carga (eager para imágenes visibles inmediatamente) */
  loading?: "eager" | "lazy";
  /** Índice opcional para vincular cálculos ópticos de galería */
  dataGalleryIdx?: number;
};

// Skeleton loader para imagen de producto (CSS puro acelerado por GPU sin consumir JS main-thread)
function ImageSkeleton({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-white/[0.04] animate-pulse ${className}`} />
  );
}

function ProductImageComponent({
  src,
  alt,
  width,
  height,
  className = "",
  priority = false,
  quality = 75,
  sizes,
  showSkeleton = true,
  onLoad,
  loading,
  dataGalleryIdx,
}: ProductImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`bg-neutral-900 flex items-center justify-center text-gray-500 ${className}`}
        style={!className?.includes('h-full') ? { width, height } : {}}
      >
        <ImageIcon className="w-12 h-12 text-gray-600" strokeWidth={1} aria-hidden="true" />
      </div>
    );
  }

  // Si no se pasan width/height, asumimos que debe usar fill
  const useFill = !width || !height || className?.includes('h-full');

  const handleLoad = () => {
    setIsLoading(false);
    onLoad?.();
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  return (
    <div className={`relative overflow-hidden ${useFill ? 'w-full h-full' : ''}`}>
      {/* Skeleton mientras carga */}
      {showSkeleton && isLoading && (
        <ImageSkeleton className="absolute inset-0 z-10" />
      )}

      <Image
        src={src}
        alt={alt}
        fill={useFill}
        width={!useFill ? width : undefined}
        height={!useFill ? height : undefined}
        quality={quality}
        className={`${className} ${useFill && !className?.includes('object-') ? 'object-cover' : ''} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-500`}
        sizes={sizes || "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"}
        priority={priority}
        loading={loading ?? (priority ? "eager" : "lazy")}
        fetchPriority={priority ? "high" : "auto"}
        onLoad={handleLoad}
        onError={handleError}
        data-gallery-idx={dataGalleryIdx}
        // Blur placeholder para imágenes externas
        placeholder="empty"
      />
    </div>
  );
}

// Memoizar el componente para evitar re-renders innecesarios
const ProductImage = memo(ProductImageComponent);
export default ProductImage;
