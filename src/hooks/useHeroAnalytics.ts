import { useEffect, useRef } from 'react';
import { trackHeroView } from '@/lib/analytics/hero';
import type { LockerRoomScene } from '@/lib/hero/lockerRoom';

/** Registra cada colección la primera vez que se muestra en esta visita a la portada. */
export function useHeroAnalytics(scene: LockerRoomScene | undefined) {
    const seen = useRef(new Set<string>());
    useEffect(() => {
        if (!scene || seen.current.has(scene.id)) return;
        seen.current.add(scene.id);
        trackHeroView(scene);
    }, [scene]);
}
