import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import Switch from '@/components/admin/ui/Switch';
import { COUNTDOWN_DAYS, SECONDS_PER_NOTICE, type MarqueeBarSettings } from '@/lib/config/marquee';

interface MarqueeBehaviorProps {
    settings: MarqueeBarSettings;
    onChange: (patch: Partial<MarqueeBarSettings>) => void;
}

/** Encendido, ritmo y cuenta regresiva. */
export default function MarqueeBehavior({ settings, onChange }: MarqueeBehaviorProps) {
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
                <Switch label="Mostrar en la portada" checked={settings.enabled} onChange={(enabled) => onChange({ enabled })} />
            </div>
            <Field label="Segundos por aviso">
                {(id) => (
                    <input id={id} type="number" inputMode="numeric" {...SECONDS_PER_NOTICE} value={settings.secondsPerNotice} onChange={(e) => onChange({ secondsPerNotice: Number(e.target.value) })} className={CONTROL} />
                )}
            </Field>
            <Field label="Cuenta regresiva, días antes" hint={<>Cambia solo el primer aviso que use {'{proximo_cierre}'}. Con 0 se apaga.</>}>
                {(id) => (
                    <input id={id} type="number" inputMode="numeric" {...COUNTDOWN_DAYS} value={settings.countdownDays} onChange={(e) => onChange({ countdownDays: Number(e.target.value) })} className={CONTROL} />
                )}
            </Field>
        </div>
    );
}
