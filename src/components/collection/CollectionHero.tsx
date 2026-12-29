import type { CSSProperties } from 'react';
import Image from 'next/image';
import CollectionBackdrop from './CollectionBackdrop';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { DEFAULT_FOCAL_POINT, zoomRatio } from '@/lib/images/focalPoint';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import { capitalizeTitle } from '@/lib/text/titleCase';
import type { SpecialBanner } from '@/lib/types';

/** Encabezado de una colección: dónde está el cliente y qué hay. Bajo, para que las prendas asomen sin bajar. */
export default function CollectionHero({ banner, totalProducts }: { banner: SpecialBanner; totalProducts: number }) {
    const title = capitalizeTitle(banner.title);
    const position = {
        '--position-mobile': banner.image_position_mobile || DEFAULT_FOCAL_POINT,
        '--position-desktop': banner.image_position_desktop || DEFAULT_FOCAL_POINT,
        '--zoom-mobile': zoomRatio(banner.image_zoom_mobile),
        '--zoom-desktop': zoomRatio(banner.image_zoom_desktop),
    } as CSSProperties;

    return (
        <header className="relative flex min-h-[17rem] items-end overflow-hidden bg-[#121319] sm:min-h-[20rem] lg:min-h-[24rem]" style={position}>
            <CollectionBackdrop banner={banner} />
            <div className="absolute inset-0 bg-black/55" />

            <div className="relative mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
                <Breadcrumb items={[{ label: 'Catálogo', href: CATALOG_BASE_PATH }, { label: title }]} className="mb-3" />
                <div className="flex items-center gap-3 sm:gap-4">
                    {banner.logo_url && (
                        <Image src={banner.logo_url} alt="" width={56} height={56} className="h-11 w-11 shrink-0 object-contain sm:h-14 sm:w-14" />
                    )}
                    <h1 className="text-balance text-3xl font-black leading-none tracking-tight text-white sm:text-5xl">{title}</h1>
                </div>
                {banner.subtitle && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white sm:text-base">{banner.subtitle}</p>}
                {totalProducts > 0 && (
                    <p className="mt-2 text-sm font-bold text-white">
                        {totalProducts} {totalProducts === 1 ? 'modelo por encargo' : 'modelos por encargo'}
                    </p>
                )}
            </div>
        </header>
    );
}
