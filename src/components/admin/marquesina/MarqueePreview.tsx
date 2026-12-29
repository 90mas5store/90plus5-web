import { useState } from 'react';
import Switch from '@/components/admin/ui/Switch';
import NoticeRotator from '@/components/notices/NoticeRotator';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { buildNotices, type MarqueeBarSettings } from '@/lib/config/marquee';
import { getNextCutoff } from '@/lib/config/orderCycle';

const NOON_MS = 12 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** La barra tal como sale en la tienda, hoy o cerca del cierre. */
export default function MarqueePreview({ settings }: { settings: MarqueeBarSettings }) {
    const policy = useOrderPolicy();
    const [nearCutoff, setNearCutoff] = useState(false);

    const now = new Date();
    const counting = new Date(getNextCutoff(policy, now).getTime() + NOON_MS - settings.countdownDays * DAY_MS);
    const showsCountdown = nearCutoff && settings.countdownDays > 0;
    const notices = buildNotices(settings, policy, showsCountdown ? counting : now).filter(({ text }) => text.trim());

    return (
        <div>
            <div className="flex min-h-10 items-center border-y border-white/[0.08] bg-primary/[0.08] px-4">
                {settings.enabled && notices.length > 0 ? (
                    <NoticeRotator notices={notices} secondsPerNotice={settings.secondsPerNotice} isPreview />
                ) : (
                    <p className="w-full text-center text-xs text-neutral-300">
                        {settings.enabled ? 'No hay avisos activos: la barra no sale en la tienda.' : 'La barra está apagada.'}
                    </p>
                )}
            </div>
            {settings.countdownDays > 0 && (
                <div className="mt-2">
                    <Switch label="Ver cómo queda cerca del cierre" checked={nearCutoff} onChange={setNearCutoff} />
                </div>
            )}
        </div>
    );
}
