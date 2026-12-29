import { sendAnalyticsEvent } from '@/components/analytics/AnalyticsTracker';
import type { LockerRoomScene, LockerShirt } from '@/lib/hero/lockerRoom';

/** Qué tocó el cliente en una colección del hero. */
export type HeroTarget = 'pestana' | 'camisa' | 'boton';

/** Lo que guarda cada evento del hero. */
export interface HeroEventDetails {
    collection: string;
    title: string;
    target?: HeroTarget;
    productId?: string;
    product?: string;
}

const describe = ({ id, title }: LockerRoomScene): HeroEventDetails => ({ collection: id, title });

export function trackHeroView(scene: LockerRoomScene) {
    sendAnalyticsEvent('hero_view', { ...describe(scene) });
}

export function trackHeroClick(scene: LockerRoomScene, target: HeroTarget, shirt?: LockerShirt) {
    const product = shirt && { productId: shirt.id, product: `${shirt.team} · ${shirt.model}` };
    sendAnalyticsEvent('hero_click', { ...describe(scene), target, ...product });
}
