'use client';

import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CARD, CONTROL, INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import Switch from '@/components/admin/ui/Switch';
import { ADD_BUTTON, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { presetFields } from '@/lib/communications/compose';
import { COMMUNICATION_PRESETS } from '@/lib/communications/templates';
import type { ActiveCouponOption, CommunicationComposePayload, TemplateKey } from '@/lib/communications/types';
import MessageExtras from './MessageExtras';

const TEMPLATES: { value: TemplateKey; label: string }[] = [
    { value: 'delay_apology', label: 'Disculpa' },
    { value: 'batch_update', label: 'Seguimiento' },
    { value: 'promotion', label: 'Promoción' },
    { value: 'custom', label: 'Libre' },
];

/** Datos que cambian en cada correo. */
const VARIABLES = [
    { token: '{{nombre}}', label: 'Poner su nombre' },
    { token: '{{pedido}}', label: 'Poner su pedido' },
];

interface MessageComposerProps {
    value: CommunicationComposePayload;
    onChange: (change: Partial<CommunicationComposePayload>) => void;
    coupons: ActiveCouponOption[];
    /** Alguno de los elegidos tiene pedido, donde se puede dejar la nota. */
    hasOrders: boolean;
}

export default function MessageComposer({ value, onChange, coupons, hasOrders }: MessageComposerProps) {
    const body = useRef<HTMLTextAreaElement>(null);
    const [extrasOpen, setExtrasOpen] = useState(false);
    const { templateKey, campaignType } = value;
    const showExtras = extrasOpen || templateKey === 'promotion';

    const insert = (token: string) => {
        const field = body.current;
        const start = field?.selectionStart ?? value.body.length;
        const end = field?.selectionEnd ?? start;
        onChange({ body: `${value.body.slice(0, start)}${token}${value.body.slice(end)}` });
        requestAnimationFrame(() => {
            field?.focus();
            field?.setSelectionRange(start + token.length, start + token.length);
        });
    };

    return (
        <section className={CARD}>
            <SectionHeader title="2. Qué les decís" description={COMMUNICATION_PRESETS[templateKey].shortDescription} />
            <div className="space-y-4">
                <Segmented label="Tipo de mensaje" options={TEMPLATES} value={templateKey} onChange={(next) => onChange(presetFields(next))} wrap />
                {templateKey === 'custom' && (
                    <Switch
                        label="Es una promoción"
                        hint="No le llega a quien se dio de baja, y trae cómo darse de baja."
                        checked={campaignType === 'marketing'}
                        onChange={(marketing) => onChange({ campaignType: marketing ? 'marketing' : 'transactional' })}
                    />
                )}
                <Field label="Asunto">{(id) => <input id={id} value={value.subject} maxLength={180} onChange={(event) => onChange({ subject: event.target.value })} className={CONTROL} />}</Field>
                <Field label="Título">{(id) => <input id={id} value={value.heading} maxLength={180} onChange={(event) => onChange({ heading: event.target.value })} className={CONTROL} />}</Field>
                <Field label="Mensaje" hint="Una línea vacía separa párrafos. Para resaltar algo, escribilo **entre asteriscos**.">
                    {(id) => (
                        <textarea ref={body} id={id} rows={9} value={value.body} maxLength={8000} onChange={(event) => onChange({ body: event.target.value })} className={`${INPUT} leading-relaxed`} />
                    )}
                </Field>
                <div className="flex flex-wrap gap-2">
                    {VARIABLES.map(({ token, label }) => (
                        <button key={token} type="button" onClick={() => insert(token)} className={ADD_BUTTON}>
                            {label}
                        </button>
                    ))}
                </div>
                {campaignType === 'transactional' && hasOrders && (
                    <Switch label="Dejar una nota en cada pedido" checked={value.logToOrderNotes} onChange={(logToOrderNotes) => onChange({ logToOrderNotes })} />
                )}
                <div className="border-t border-white/[0.06] pt-2">
                    {templateKey !== 'promotion' && (
                        <button type="button" onClick={() => setExtrasOpen(!extrasOpen)} aria-expanded={showExtras} className={`${TEXT_BUTTON} w-full justify-between`}>
                            Botón, cupón y foto
                            <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${showExtras ? 'rotate-180' : ''}`} />
                        </button>
                    )}
                    {showExtras && <MessageExtras value={value} onChange={onChange} coupons={coupons} />}
                </div>
            </div>
        </section>
    );
}
