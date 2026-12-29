'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import type { SpecialBanner } from '@/lib/types';

/** El video es solo para pantallas grandes y espera a que cargue lo importante. */
const VIDEO_QUERY = '(min-width: 768px)';
const VIDEO_DELAY_MS = 600;

const POSITION = '[object-position:var(--position-mobile)] md:[object-position:var(--position-desktop)]';

/** Foto (o video) de fondo del encabezado de una colección. */
export default function CollectionBackdrop({ banner }: { banner: SpecialBanner }) {
    const { background_image_url: image, background_video_url: video } = banner;
    const [showVideo, setShowVideo] = useState(false);

    useEffect(() => {
        if (!video || !window.matchMedia(VIDEO_QUERY).matches) return;
        const timer = setTimeout(() => setShowVideo(true), VIDEO_DELAY_MS);
        return () => clearTimeout(timer);
    }, [video]);

    return (
        <>
            {image && <Image src={image} alt="" fill priority sizes="100vw" className={`object-cover ${POSITION}`} />}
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
        </>
    );
}
