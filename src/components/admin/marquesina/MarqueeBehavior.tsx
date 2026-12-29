import { INPUT } from '@/components/admin/surfaces';
import { COUNTDOWN_DAYS, SECONDS_PER_NOTICE, type MarqueeBarSettings } from '@/lib/config/marquee';

const LABEL = 'text-xs font-semibold text-neutral-300';
const HINT = 'mt-1 block font-normal text-neutral-400';

interface MarqueeBehaviorProps {
    settings: MarqueeBarSettings;
    onChange: (patch: Partial<MarqueeBarSettings>) => void;
}

/** Encendido, ritmo y cuenta regresiva. */
export default function MarqueeBehavior({ settings, onChange }: MarqueeBehaviorProps) {
    return (
        <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex min-h-9 cursor-pointer items-center gap-2 self-start text-xs font-semibold text-neutral-300 sm:mt-6">
                <input type="checkbox" checked={settings.enabled} onChange={(e) => onChange({ enabled: e.target.checked })} className="h-4 w-4 accent-white" />
                Mostrar la barra en la portada
            </label>
            <label className={LABEL}>
                Segundos por aviso
                <input
                    type="number"
                    min={SECONDS_PER_NOTICE.min}
                    max={SECONDS_PER_NOTICE.max}
                    value={settings.secondsPerNotice}
                    onChange={(e) => onChange({ secondsPerNotice: Number(e.target.value) })}
                    className={`${INPUT} mt-1.5`}
                />
            </label>
            <label className={LABEL}>
                Cuenta regresiva: días antes del cierre
                <input
                    type="number"
                    min={COUNTDOWN_DAYS.min}
                    max={COUNTDOWN_DAYS.max}
                    value={settings.countdownDays}
                    onChange={(e) => onChange({ countdownDays: Number(e.target.value) })}
                    className={`${INPUT} mt-1.5`}
                />
                <span className={HINT}>Cambia solo el primer aviso que use {'{proximo_cierre}'}. Con 0 se apaga.</span>
            </label>
        </div>
    );
}
