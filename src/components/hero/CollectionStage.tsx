'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { LockerRoomScene, LockerShirt } from '@/lib/hero/lockerRoom';
import { buttonClass } from '@/lib/ui/button';
import ShirtRail from './ShirtRail';
import { zoomedSizes } from '@/lib/images/focalPoint';

interface CollectionStageProps {
    scenes: LockerRoomScene[];
    index: number;
    showVideo?: boolean;
    /** El cliente va a la colección o a una de sus camisas. */
    onPick?: (scene: LockerRoomScene, target: 'boton' | 'camisa', shirt?: LockerShirt) => void;
    /** Selector de colecciones. */
    children?: ReactNode;
}

/** Pantalla menos encabezado, marquesina, menú inferior del celular y lo que asoman las camisas. */
const HEIGHT = 'h-[calc(100svh-19.5rem)] min-h-[330px] max-h-[620px] md:h-[calc(100svh-17.5rem)] md:min-h-[380px] md:max-h-[720px]';

/** Fondo de una colección: se acerca despacio, baja más lento que la página y se apaga al descubrir las camisas. */
function Wall({ scene, isActive, isFirst, showVideo }: { scene: LockerRoomScene; isActive: boolean; isFirst: boolean; showVideo: boolean }) {
    const fit = 'object-cover [object-position:var(--wall)] wide:[object-position:var(--wall-wide)]';
    return (
        <div
            style={{
                '--wall': scene.wallPositionMobile,
                '--wall-wide': scene.wallPositionDesktop,
                '--wall-zoom': scene.wallZoomMobile,
                '--wall-zoom-wide': scene.wallZoomDesktop,
            } as CSSProperties}
            data-photo-box
            className={`absolute inset-0 transition-opacity duration-700 ${isActive ? 'opacity-100' : 'opacity-0'}`}
        >
            {/* Se acerca hacia el encuadre elegido, para que lo importante no se salga al empezar */}
            <div className={`absolute inset-0 [scale:var(--wall-zoom)] [transform-origin:var(--wall)] wide:[scale:var(--wall-zoom-wide)] wide:[transform-origin:var(--wall-wide)] ${isActive ? 'motion-safe:animate-drift' : ''}`}>
                {scene.wallImage && <Image src={scene.wallImage} alt="" fill priority={isFirst} sizes={zoomedSizes(scene.wallZoomMobile, scene.wallZoomDesktop)} className={fit} />}
                {showVideo && isActive && scene.wallVideo && (
                    <video src={scene.wallVideo} autoPlay loop muted playsInline aria-hidden="true" className={`absolute inset-0 h-full w-full ${fit} motion-safe:animate-[appear_700ms_ease-out]`} />
                )}
            </div>
        </div>
    );
}

/** Una colección a la vez: su foto y su texto al entrar; al bajar, sus camisas colgadas. */
export default function CollectionStage({ scenes, index, showVideo = false, onPick, children }: CollectionStageProps) {
    const scene = scenes[index] ?? scenes[0];
    return (
        <div className="relative overflow-hidden bg-[#07080a] [container-type:inline-size]">
            <div aria-hidden="true" className="absolute inset-0 [transform:translate3d(0,calc(var(--shift)*0.3px),0)]">
                {scenes.map((item, position) => (
                    <Wall key={item.id} scene={item} isActive={item === scene} isFirst={position === 0} showVideo={showVideo} />
                ))}
            </div>
            <div aria-hidden="true" className="absolute inset-0 bg-[#07080a] [opacity:calc(0.45+var(--reveal)*0.37)]" />

            <div className={`relative mx-auto flex max-w-7xl flex-col justify-end px-4 pb-5 pt-8 wide:px-6 wide:pb-8 ${HEIGHT}`}>
                <div key={scene.id} className="flex flex-col items-start">
                    {scene.logo && (
                        <Image src={scene.logo} alt="" width={72} height={72} className="mb-3 h-11 w-11 object-contain motion-safe:animate-rise wide:h-16 wide:w-16" />
                    )}
                    <h2 className="line-clamp-2 text-4xl font-black uppercase leading-[1.1] tracking-tight text-white motion-safe:animate-rise motion-safe:[animation-delay:80ms] wide:text-7xl">
                        {scene.title}
                    </h2>
                    {(scene.badge || scene.subtitle) && (
                        <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-white motion-safe:animate-rise motion-safe:[animation-delay:160ms] wide:text-lg">
                            {scene.badge && <strong className="font-bold">{scene.badge}. </strong>}
                            {scene.subtitle}
                        </p>
                    )}
                    <Link href={scene.href} onClick={() => onPick?.(scene, 'boton')} className={buttonClass('primary', 'md', 'mt-4 motion-safe:animate-rise motion-safe:[animation-delay:240ms]')}>
                        {scene.buttonText}
                    </Link>
                </div>
                {children}
            </div>

            {scene.shirts.length > 0 && (
                <div className="relative">
                    <ShirtRail key={scene.id} label={scene.title} shirts={scene.shirts} isPriority={index === 0} onPick={(shirt) => onPick?.(scene, 'camisa', shirt)} />
                </div>
            )}
        </div>
    );
}
