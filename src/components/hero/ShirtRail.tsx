'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type CSSProperties } from 'react';
import TeamLogo from '@/components/TeamLogo';
import RowArrows from '@/components/ui/RowArrows';
import { usePrefersReducedMotion } from '@/hooks/useOptimization';
import { useRowScroll } from '@/hooks/useRowScroll';
import { useSwingingShirts } from '@/hooks/useSwingingShirts';
import type { LockerShirt } from '@/lib/hero/lockerRoom';

/** Todas miden lo mismo de alto; el ancho sale de la silueta de cada una. */
const SHIRT_HEIGHT = 'h-[40cqw] max-h-[210px] wide:h-[clamp(200px,18cqw,260px)] wide:max-h-none';
const DEFAULT_RATIO = 0.75;

interface HangingShirtProps {
    shirt: LockerShirt;
    index: number;
    isPriority: boolean;
    onPick: () => void;
}

/** Una camisa en su gancho. Se descubre con --reveal, gira con --turn y `data-swing` la mece. */
function HangingShirt({ shirt, index, isPriority, onPick }: HangingShirtProps) {
    const [isMissing, setIsMissing] = useState(false);
    const [ratio, setRatio] = useState(shirt.ratio ?? DEFAULT_RATIO);
    if (isMissing) return null;

    return (
        <li
            style={{ '--i': Math.min(index, 6) } as CSSProperties}
            className="shrink-0 [--own:clamp(0,calc(var(--reveal)*1.6-var(--i)*0.1),1)]"
        >
            <Link
                href={shirt.href}
                draggable={false}
                onClick={onPick}
                aria-label={`Ver ${shirt.team} ${shirt.model}`}
                className="group block transition-opacity duration-300 [transform:translateY(calc((1-var(--own))*48px))] [@media(hover:hover)]:group-hover/rail:opacity-50 [@media(hover:hover)]:hover:!opacity-100"
            >
                <span data-swing className="block origin-top">
                    <span style={{ animationDelay: `${Math.min(index, 8) * 80}ms` }} className="block origin-top motion-safe:animate-hang">
                        <span
                            style={{ animationDelay: `${index * -1370}ms`, animationDuration: `${3.4 + (index % 4) * 0.55}s` }}
                            className="block origin-top motion-safe:animate-sway"
                        >
                            {/* El gancho sigue más arriba del tubo para no despegarse cuando la camisa sube */}
                            <svg viewBox="0 0 60 88" aria-hidden="true" className="mx-auto -mt-14 block h-[88px] w-[60px] fill-none stroke-neutral-300 [stroke-width:2]">
                                <path d="M30 0V74M30 74L6 88M30 74L54 88" strokeLinecap="round" />
                            </svg>
                            <span
                                style={{ aspectRatio: ratio }}
                                className={`relative mx-auto -mt-2 block origin-top transition-transform duration-300 ease-out [transform:perspective(700px)_rotateY(calc(var(--turn,0)*1deg))] group-hover:[transform:perspective(700px)_rotateY(calc(var(--turn,0)*1deg))_scale(1.05)] group-active:[transform:scale(0.97)] motion-reduce:!transform-none ${SHIRT_HEIGHT}`}
                            >
                                <Image
                                    src={shirt.image}
                                    alt=""
                                    fill
                                    unoptimized
                                    draggable={false}
                                    priority={isPriority}
                                    onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
                                        if (!shirt.ratio && naturalHeight) setRatio(naturalWidth / naturalHeight);
                                    }}
                                    onError={() => setIsMissing(true)}
                                    className="object-contain object-top"
                                />
                            </span>
                        </span>
                    </span>
                </span>
                {/* En su propia capa: la camisa pasa por detrás al crecer o mecerse */}
                <span className="relative z-10 mx-auto mt-4 flex w-0 min-w-full flex-col items-center gap-1 text-center transition-transform duration-300 [opacity:var(--own)] [@media(hover:hover)]:group-hover:translate-y-1.5">
                    {shirt.logo && <TeamLogo src={shirt.logo} alt="" size={24} />}
                    <span className="line-clamp-1 w-full text-xs font-bold text-white wide:text-sm">{shirt.team}</span>
                    <span className="line-clamp-1 w-full text-xs text-neutral-300">{shirt.model}</span>
                </span>
            </Link>
        </li>
    );
}

interface ShirtRailProps {
    label: string;
    shirts: LockerShirt[];
    isPriority: boolean;
    onPick: (shirt: LockerShirt) => void;
}

/** El tubo del camerino con las camisas de la colección. Se desliza con el dedo, arrastrando o con las flechas. */
export default function ShirtRail({ label, shirts, isPriority, onPick }: ShirtRailProps) {
    const listRef = useRef<HTMLUListElement>(null);
    const { edges, move } = useRowScroll(listRef, shirts.length);
    useSwingingShirts(listRef, !usePrefersReducedMotion());

    return (
        <div className="relative">
            <div aria-hidden="true" className="h-[3px] bg-neutral-300" />
            {/* En la línea de las colecciones, justo encima del tubo */}
            <div className="pointer-events-none absolute inset-x-0 bottom-full mx-auto hidden max-w-7xl justify-end px-6 pb-9 wide:flex">
                <RowArrows label={`Camisas de ${label}`} edges={edges} onMove={move} className="pointer-events-auto" />
            </div>
            <ul
                ref={listRef}
                aria-label={`Camisas de ${label}`}
                className={`group/rail flex gap-[4cqw] overflow-x-auto overflow-y-hidden px-4 pb-6 scrollbar-none [justify-content:safe_center] wide:gap-7 wide:px-[max(1.5rem,calc((100cqw-80rem)/2+1.5rem))] wide:pb-9 ${
                    edges.start && edges.end ? '' : '[@media(hover:hover)]:cursor-grab [@media(hover:hover)]:active:cursor-grabbing'
                }`}
            >
                {shirts.map((shirt, index) => (
                    <HangingShirt key={shirt.id} shirt={shirt} index={index} isPriority={isPriority && index < 3} onPick={() => onPick(shirt)} />
                ))}
            </ul>
        </div>
    );
}
