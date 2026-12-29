import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import type { ActiveCouponOption, CommunicationComposePayload } from '@/lib/communications/types';
import EmailImageField from './EmailImageField';

interface MessageExtrasProps {
    value: CommunicationComposePayload;
    onChange: (change: Partial<CommunicationComposePayload>) => void;
    coupons: ActiveCouponOption[];
}

/** Lo que no siempre lleva el correo. */
export default function MessageExtras({ value, onChange, coupons }: MessageExtrasProps) {
    return (
        <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <Field label="Texto del botón">
                {(id) => <input id={id} value={value.ctaLabel ?? ''} maxLength={80} onChange={(event) => onChange({ ctaLabel: event.target.value })} className={CONTROL} />}
            </Field>
            <Field label="A dónde lleva" hint="Vacío, lleva a rastrear su pedido.">
                {(id) => (
                    <input id={id} value={value.ctaUrl ?? ''} maxLength={500} autoCapitalize="none" placeholder="/catalogo" onChange={(event) => onChange({ ctaUrl: event.target.value })} className={CONTROL} />
                )}
            </Field>
            <Field label="Cupón">
                {(id) => (
                    <select
                        id={id}
                        value={value.couponCode ?? ''}
                        onChange={({ target }) => onChange({ couponCode: target.value, couponDiscountPct: coupons.find(({ code }) => code === target.value)?.discountPct ?? null })}
                        className={CONTROL}
                    >
                        <option value="">Sin cupón</option>
                        {coupons.map(({ id: couponId, code, discountPct }) => (
                            <option key={couponId} value={code}>
                                {code} · {discountPct}% de descuento
                            </option>
                        ))}
                    </select>
                )}
            </Field>
            <EmailImageField value={value.bannerUrl ?? ''} onChange={(bannerUrl) => onChange({ bannerUrl })} />
        </div>
    );
}
