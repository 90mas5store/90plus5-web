'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import CollectionStage from '@/components/hero/CollectionStage';
import CollectionTabs from '@/components/hero/CollectionTabs';
import { useHangingMotion } from '@/hooks/useHangingMotion';
import { useHeroAnalytics } from '@/hooks/useHeroAnalytics';
import { usePrefersReducedMotion } from '@/hooks/useOptimization';
import { useQuietZone } from '@/hooks/useQuietZone';
import { trackHeroClick } from '@/lib/analytics/hero';
import type { LockerRoomScene } from '@/lib/hero/lockerRoom';
import { QUIET_ZONE } from '@/lib/ui/quietZone';

/** Pantalla menos encabezado, marquesina, menú inferior del celular y lo que asoman las camisas. */
const HEIGHT = 'h-[calc(100svh-19.5rem)] min-h-[330px] max-h-[620px] md:h-[calc(100svh-17.5rem)] md:min-h-[380px] md:max-h-[720px]';
/** El video espera a que cargue la foto y solo baja en pantallas grandes. */
const VIDEO = { delayMs: 800, minWidth: 768 };

const PRELOAD_DELAY_MS = 2500;
/** Las que se ven sin deslizar; el resto se carga al acercarse. */
const PRELOAD_SHIRTS = 7;

const START = { '--shift': 0, '--reveal': 0 } as CSSProperties;

/** Las colecciones del admin. Rotan solas hasta que el cliente elige una o baja a ver sus camisas. */
export default function HomeHero({ scenes }: { scenes: LockerRoomScene[] }) {
    const [index, setIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isTaken, setIsTaken] = useState(false);
    const [canPlayVideo, setCanPlayVideo] = useState(false);
    const stageRef = useRef<HTMLElement>(null);
    const reducedMotion = usePrefersReducedMotion();
    const isRevealed = useHangingMotion(stageRef, !reducedMotion);
    useQuietZone(stageRef);
    useHeroAnalytics(scenes[index]);
    const isRotating = scenes.length > 1 && !isTaken && !reducedMotion;

    useEffect(() => {
        if (reducedMotion || window.innerWidth < VIDEO.minWidth) return;
        const timer = setTimeout(() => setCanPlayVideo(true), VIDEO.delayMs);
        return () => clearTimeout(timer);
    }, [reducedMotion]);

    // Las camisas de las otras colecciones se cargan aparte, para que al cambiar no se vean ganchos vacíos
    useEffect(() => {
        const timer = setTimeout(() => {
            scenes.slice(1).flatMap(({ shirts }) => shirts.slice(0, PRELOAD_SHIRTS)).forEach(({ image }) => {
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
            {...QUIET_ZONE}
            style={START}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            <CollectionStage scenes={scenes} index={index} heightClass={HEIGHT} showVideo={canPlayVideo} onPick={trackHeroClick}>
                {scenes.length > 1 && (
                    <CollectionTabs
                        scenes={scenes}
                        index={index}
                        isRotating={isRotating}
                        isPaused={isPaused || isRevealed}
                        onTimeUp={() => setIndex((index + 1) % scenes.length)}
                        onChoose={(position) => {
                            setIsTaken(true);
                            setIndex(position);
                            trackHeroClick(scenes[position], 'pestana');
                        }}
                    />
                )}
            </CollectionStage>
        </section>
    );
}
