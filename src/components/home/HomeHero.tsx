'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import CollectionStage from '@/components/hero/CollectionStage';
import { useHangingMotion } from '@/hooks/useHangingMotion';
import { usePrefersReducedMotion } from '@/hooks/useOptimization';
import type { LockerRoomScene } from '@/lib/hero/lockerRoom';

/** Pantalla menos encabezado, marquesina, menú inferior del celular y lo que asoman las camisas. */
const HEIGHT = 'h-[calc(100svh-19rem)] min-h-[330px] max-h-[620px] md:h-[calc(100svh-17.5rem)] md:min-h-[380px] md:max-h-[720px]';
/** Lo que dura cada colección es lo que tarda en llenarse su línea. */
const CLOCK = 'animate-[fill_9s_linear_both]';
/** El video espera a que cargue la foto y solo baja en pantallas grandes. */
const VIDEO = { delayMs: 800, minWidth: 768 };

const PRELOAD_DELAY_MS = 2500;

const START = { '--shift': 0, '--reveal': 0, '--swing': 0 } as CSSProperties;

/** Las colecciones del admin. Rotan solas hasta que el cliente elige una o baja a ver sus camisas. */
export default function HomeHero({ scenes }: { scenes: LockerRoomScene[] }) {
    const [index, setIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isTaken, setIsTaken] = useState(false);
    const [canPlayVideo, setCanPlayVideo] = useState(false);
    const stageRef = useRef<HTMLElement>(null);
    const reducedMotion = usePrefersReducedMotion();
    const isRevealed = useHangingMotion(stageRef, !reducedMotion);
    const isRotating = scenes.length > 1 && !isTaken && !reducedMotion;

    useEffect(() => {
        if (reducedMotion || window.innerWidth < VIDEO.minWidth) return;
        const timer = setTimeout(() => setCanPlayVideo(true), VIDEO.delayMs);
        return () => clearTimeout(timer);
    }, [reducedMotion]);

    // Las camisas de las otras colecciones se cargan aparte, para que al cambiar no se vean ganchos vacíos
    useEffect(() => {
        const timer = setTimeout(() => {
            scenes.slice(1).flatMap(({ shirts }) => shirts).forEach(({ image }) => {
                new window.Image().src = image;
            });
        }, PRELOAD_DELAY_MS);
        return () => clearTimeout(timer);
    }, [scenes]);

    if (scenes.length === 0) return null;

    return (
        <section
            ref={stageRef}
            aria-label="Colecciones"
            style={START}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            <CollectionStage scenes={scenes} index={index} heightClass={HEIGHT} showVideo={canPlayVideo}>
                {scenes.length > 1 && (
                    <div className="mt-5 flex gap-x-6 overflow-x-auto scrollbar-none wide:mt-8">
                        {scenes.map(({ id, title }, position) => {
                            const isCurrent = position === index;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    aria-pressed={isCurrent}
                                    onClick={() => {
                                        setIsTaken(true);
                                        setIndex(position);
                                    }}
                                    className={`relative min-h-11 shrink-0 whitespace-nowrap text-xs font-bold uppercase tracking-wide transition-colors ${isCurrent ? 'text-white' : 'text-neutral-300 hover:text-white'}`}
                                >
                                    {title}
                                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/25" />
                                    {isCurrent && (
                                        <span
                                            aria-hidden="true"
                                            // La línea es el reloj: al llenarse, pasa a la siguiente colección
                                            onAnimationEnd={() => setIndex((position + 1) % scenes.length)}
                                            style={{ animationPlayState: isPaused || isRevealed ? 'paused' : 'running' }}
                                            className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary ${isRotating ? CLOCK : ''}`}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </CollectionStage>
        </section>
    );
}
