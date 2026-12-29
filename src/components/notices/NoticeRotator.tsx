'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Notice } from '@/lib/config/marquee';

interface NoticeRotatorProps {
    notices: Notice[];
    secondsPerNotice: number;
    /** En la vista previa del admin los avisos no llevan a ningún lado. */
    isPreview?: boolean;
}

/** Un aviso a la vez, centrado y quieto. Espera mientras tenga el mouse o el foco encima. */
export default function NoticeRotator({ notices, secondsPerNotice, isPreview = false }: NoticeRotatorProps) {
    const [turn, setTurn] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const current = turn % notices.length;

    useEffect(() => {
        if (isPaused || notices.length < 2) return;
        const timer = setTimeout(() => setTurn((value) => value + 1), secondsPerNotice * 1000);
        return () => clearTimeout(timer);
    }, [turn, isPaused, notices.length, secondsPerNotice]);

    return (
        // Todos ocupan el mismo lugar: la barra mide siempre lo que el más largo y no salta al cambiar.
        // El que entra espera a que el otro termine de salir, para que no se encimen.
        <ul
            className="grid w-full"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
        >
            {notices.map(({ id, highlight, text, href }, index) => {
                const content = (
                    <span className="line-clamp-2 text-balance">
                        {highlight && <strong className="font-bold text-white">{highlight}: </strong>}
                        {text}
                    </span>
                );
                const className = 'flex min-h-10 w-full items-center justify-center py-1 text-center text-xs leading-4 text-white/85';
                return (
                    <li
                        key={id}
                        className={`transition-[opacity,transform,visibility] duration-200 ease-out [grid-area:1/1] motion-reduce:transition-none ${
                            index === current ? 'delay-200' : 'invisible translate-y-1.5 opacity-0'
                        }`}
                    >
                        {href && !isPreview ? (
                            <Link href={href} className={`${className} transition-colors hover:text-white hover:underline hover:underline-offset-4`}>{content}</Link>
                        ) : (
                            <p className={className}>{content}</p>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
