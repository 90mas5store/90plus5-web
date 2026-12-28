'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import TeamLogo from '@/components/TeamLogo';
import type { LockerShirt } from '@/lib/hero/lockerRoom';

const at = (index: number) => ({ '--i': index }) as CSSProperties;

/** Una camisa en su gancho. Se descubre con --reveal y se mece con --swing (los escribe useHangingMotion). */
function HangingShirt({ shirt, index, isPriority }: { shirt: LockerShirt; index: number; isPriority: boolean }) {
    const [isMissing, setIsMissing] = useState(false);
    if (isMissing) return null;

    return (
        <li
            style={at(index)}
            className="w-[30cqw] shrink-0 snap-start [--own:clamp(0,calc(var(--reveal)*1.6-var(--i)*0.1),1)] wide:w-[calc((100%-6.25rem)/6)]"
        >
            <Link
                href={shirt.href}
                aria-label={`Ver ${shirt.team} ${shirt.model}`}
                className="group block rounded-xl transition-opacity duration-300 [transform:translateY(calc((1-var(--own))*48px))] [@media(hover:hover)]:group-hover/rail:opacity-50 [@media(hover:hover)]:hover:!opacity-100"
            >
                <span className="block origin-top [transform:rotate(calc(var(--swing)*(1deg+var(--i)*0.14deg)))]">
                    <span style={{ animationDelay: `${index * 80}ms` }} className="block origin-top motion-safe:animate-hang">
                        <span style={{ animationDelay: `${index * -1100}ms` }} className="block origin-top motion-safe:animate-sway">
                            <span className="block origin-top transition-transform duration-500 ease-out group-hover:scale-[1.07] motion-reduce:transition-none">
                                {/* El gancho sigue más arriba del tubo para no despegarse cuando la camisa sube */}
                                <svg viewBox="0 0 60 88" aria-hidden="true" className="mx-auto -mt-14 block h-[88px] w-[60px] fill-none stroke-neutral-300 [stroke-width:2]">
                                    <path d="M30 0V74M30 74L6 88M30 74L54 88" strokeLinecap="round" />
                                </svg>
                                <span className="relative -mt-2 block aspect-[3/4]">
                                    <Image
                                        src={shirt.image}
                                        alt=""
                                        fill
                                        unoptimized
                                        priority={isPriority}
                                        onError={() => setIsMissing(true)}
                                        className="object-contain object-top"
                                    />
                                </span>
                            </span>
                        </span>
                    </span>
                </span>
                <span className="mt-3 flex items-center justify-center gap-2 px-1 text-xs font-bold text-white [opacity:var(--own)] wide:text-sm">
                    {shirt.logo && <TeamLogo src={shirt.logo} alt="" size={22} className="shrink-0" />}
                    <span className="truncate">{shirt.team}</span>
                </span>
            </Link>
        </li>
    );
}

/** El tubo del camerino con las camisas de la colección. */
export default function ShirtRail({ shirts, isPriority }: { shirts: LockerShirt[]; isPriority: boolean }) {
    return (
        <div>
            <div aria-hidden="true" className="h-[3px] bg-neutral-300" />
            <ul className="group/rail mx-auto flex max-w-7xl snap-x scroll-px-4 gap-[3cqw] overflow-x-auto overflow-y-hidden px-4 pb-6 scrollbar-none wide:justify-center wide:gap-5 wide:px-6 wide:pb-9">
                {shirts.map((shirt, index) => (
                    <HangingShirt key={shirt.id} shirt={shirt} index={index} isPriority={isPriority && index < 3} />
                ))}
            </ul>
        </div>
    );
}
