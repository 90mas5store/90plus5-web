'use client';

import GoalAlert from '@/components/notices/GoalAlert';
import NoticeRotator from '@/components/notices/NoticeRotator';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { useGoalAlert } from '@/hooks/useGoalAlert';
import { useStoreDay } from '@/hooks/useStoreDay';
import { buildNotices, type MarqueeBarSettings } from '@/lib/config/marquee';

interface HomeTrustBarProps {
    settings: MarqueeBarSettings;
    /** Día de Honduras al armar la página ("2030-01-31"). */
    day: string;
}

/** Barra de avisos de la portada. Un gol en vivo le gana a los avisos. */
export default function HomeTrustBar({ settings, day }: HomeTrustBarProps) {
    const goal = useGoalAlert();
    const notices = buildNotices(settings, useOrderPolicy(), useStoreDay(day));
    if (!goal && (!settings.enabled || notices.length === 0)) return null;

    return (
        <section
            aria-label="Avisos de la tienda"
            className="relative z-20 border-b border-white/[0.08] bg-[#0c0d12]"
            style={{ paddingTop: 'var(--header-height, 4.5rem)' }}
        >
            <div className={goal ? 'bg-red-950' : 'bg-primary/[0.08]'}>
                <div className="mx-auto flex min-h-10 max-w-7xl items-center px-4 sm:px-6">
                    {goal ? <GoalAlert goal={goal} /> : <NoticeRotator notices={notices} secondsPerNotice={settings.secondsPerNotice} />}
                </div>
            </div>
        </section>
    );
}
