'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { zoomRatio, zoomedSizes } from '@/lib/images/focalPoint';
import type { SpecialBanner } from '@/lib/types';

/** El video es solo para pantallas grandes y espera a que cargue lo importante. */
const VIDEO_QUERY = '(min-width: 768px)';
const VIDEO_DELAY_MS = 600;

const POSITION = '[object-position:var(--position-mobile)] md:[object-position:var(--position-desktop)]';

const ZOOM = '[scale:var(--zoom-mobile)] [transform-origin:var(--position-mobile)] md:[scale:var(--zoom-desktop)] md:[transform-origin:var(--position-desktop)]';

/** Foto (o video) de fondo del encabezado de una colección. */
export default function CollectionBackdrop({ banner }: { banner: SpecialBanner }) {
    const { background_image_url: image, background_video_url: video } = banner;
    const boxRef = useRef<HTMLDivElement>(null);
    const [showVideo, setShowVideo] = useState(false);

    useEffect(() => {
        // La pantalla donde se dibuja: en la vista previa del admin no es la ventana principal
        const screen = boxRef.current?.ownerDocument.defaultView;
        if (!video || !screen?.matchMedia(VIDEO_QUERY).matches) return;
        const timer = setTimeout(() => setShowVideo(true), VIDEO_DELAY_MS);
        return () => clearTimeout(timer);
    }, [video]);

    return (
        <div ref={boxRef} data-photo-box className={`absolute inset-0 ${ZOOM}`}>
            {image && <Image src={image} alt="" fill priority sizes={zoomedSizes(zoomRatio(banner.image_zoom_mobile), zoomRatio(banner.image_zoom_desktop))} className={`object-cover ${POSITION}`} />}
            {video && showVideo && (
                <video
                    src={video}
                    autoPlay
                    loop
                    muted
                    playsInline
                    onError={() => setShowVideo(false)}
                    className={`absolute inset-0 h-full w-full object-cover ${POSITION}`}
                />
            )}
        </div>
    );
}
