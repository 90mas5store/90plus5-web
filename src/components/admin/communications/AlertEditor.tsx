'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CONTROL, INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import { HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import { ALERT_VARIABLES, type AlertKind, type AlertModel, type AlertSamples, type CustomerAlertsSettings } from '@/lib/config/customerAlerts';
import AlertPreview from './AlertPreview';
import { ALERT_TEXTS, type AlertStats } from './alertTexts';
import ClosingProductsField from './ClosingProductsField';
import EmailImageField from './EmailImageField';

type AlertChange = Partial<CustomerAlertsSettings['cart'] & CustomerAlertsSettings['closing']>;

interface AlertEditorProps {
    kind: AlertKind;
    settings: CustomerAlertsSettings;
    samples: AlertSamples;
    stats?: AlertStats;
    canToggle: boolean;
    onChange: (change: AlertChange) => void;
    onChooseClosing: (models: AlertModel[]) => void;
}

/** Un aviso: encenderlo, y ver y editar el correo que manda. */
export default function AlertEditor({ kind, settings, samples, stats, canToggle, onChange, onChooseClosing }: AlertEditorProps) {
    const [open, setOpen] = useState(false);
    const alert = settings[kind];
    const { title, where, asked } = ALERT_TEXTS[kind];

    const number = (label: string, field: 'hours' | 'daysBefore', value: number, min: number, max: number) => (
        <Field label={label}>
            {(id) => (
                <input id={id} type="number" inputMode="numeric" required min={min} max={max} value={value || ''} onChange={(event) => onChange({ [field]: Number(event.target.value) })} className={CONTROL} />
            )}
        </Field>
    );
    const text = (label: string, field: 'subject' | 'heading' | 'cta', maxLength: number) => (
        <Field label={label}>{(id) => <input id={id} required maxLength={maxLength} value={alert[field]} onChange={(event) => onChange({ [field]: event.target.value })} className={CONTROL} />}</Field>
    );

    return (
        <div className="py-4 first:pt-0">
            <fieldset disabled={!canToggle} className={canToggle ? '' : 'opacity-50'}>
                <Switch label={title} hint={where} checked={alert.enabled} onChange={(enabled) => onChange({ enabled })} />
            </fieldset>
            {stats && (
                <p className="mt-1 text-xs text-neutral-300">
                    {stats.asked} {asked} · {stats.sent} enviados en 30 días
                </p>
            )}
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={TEXT_BUTTON}>
                Ver y editar el correo
                <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div className="mt-2 grid gap-6 lg:grid-cols-2">
                    <div className="grid min-w-0 content-start gap-4">
                        {kind === 'cart' && number('Horas de espera', 'hours', settings.cart.hours, 2, 72)}
                        {kind === 'closing' && number('Días antes del cierre', 'daysBefore', settings.closing.daysBefore, 1, 5)}
                        {text('Asunto', 'subject', 120)}
                        {text('Título', 'heading', 120)}
                        <Field label="Mensaje" hint="Para resaltar algo, escribilo **entre asteriscos**.">
                            {(id) => <textarea id={id} rows={7} required maxLength={1500} value={alert.body} onChange={(event) => onChange({ body: event.target.value })} className={`${INPUT} leading-relaxed`} />}
                        </Field>
                        {text('Botón', 'cta', 40)}
                        {kind === 'closing' && <ClosingProductsField value={samples.closingChosen} onChange={onChooseClosing} />}
                        <EmailImageField value={alert.image} onChange={(image) => onChange({ image })} />
                        <p className={HINT}>
                            {ALERT_VARIABLES[kind].length > 0 && `${ALERT_VARIABLES[kind].join(' y ')} se completa solo. `}
                            {kind !== 'closing' && 'Los productos se agregan solos, con su foto.'}
                        </p>
                    </div>
                    <AlertPreview kind={kind} settings={settings} samples={samples} />
                </div>
            )}
        </div>
    );
}
