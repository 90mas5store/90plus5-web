import PaymentFields from '@/components/admin/orders/PaymentFields';
import { CONTROL } from '@/components/admin/surfaces';
import Facts from '@/components/admin/ui/Facts';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import Segmented from '@/components/admin/ui/Segmented';
import { NOTICE } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import { formatLempiras } from '@/lib/accounting/report';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { MANUAL_SALES_CHANNELS, QUICK_SALE_DELIVERY_STATUSES } from '@/lib/config/salesChannels';
import QuickSaleItemAdder from './QuickSaleItemAdder';
import QuickSaleLine from './QuickSaleLine';
import type { ManualChannel, QuickSaleDraft, useQuickSale } from './useQuickSale';

const CHANNELS = MANUAL_SALES_CHANNELS as readonly { value: ManualChannel; label: string }[];
const PAID = [
    { value: 'full', label: 'Pagó todo' },
    { value: 'part', label: 'Dejó una parte' },
] as const;

type TextKey = 'name' | 'phone' | 'email' | 'municipality' | 'department' | 'address' | 'note';

export default function QuickSaleForm({ sale, onClose }: { sale: ReturnType<typeof useQuickSale>; onClose: () => void }) {
    const { draft, set, setItem, setPayFull, totals, saving, save } = sale;

    const text = (key: TextKey, label: string, { half = false, hint, type = 'text' }: { half?: boolean; hint?: string; type?: string } = {}) => (
        <Field label={label} hint={hint} className={half ? 'half' : ''}>
            {(id) => <input id={id} type={type} value={draft[key]} maxLength={300} onChange={(event) => set({ [key]: event.target.value } as Partial<QuickSaleDraft>)} className={CONTROL} />}
        </Field>
    );

    return (
        <FormSheet
            title="Venta rápida"
            submitLabel={totals.total > 0 ? `Registrar venta de ${formatLempiras(totals.total)}` : 'Registrar venta'}
            saving={saving}
            disabled={draft.items.length === 0}
            onSubmit={save}
            onClose={onClose}
        >
            <QuickSaleItemAdder onAdd={(item) => set({ items: [...draft.items, item] })} />
            {draft.items.length > 0 && (
                <ul className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                    {draft.items.map((item) => (
                        <QuickSaleLine
                            key={item.uid}
                            item={item}
                            onChange={(change) => setItem(item.uid, change)}
                            onRemove={() => set({ items: draft.items.filter(({ uid }) => uid !== item.uid) })}
                        />
                    ))}
                </ul>
            )}
            <Segmented label="Dónde se vendió" options={CHANNELS} value={draft.channel} onChange={(channel) => set({ channel })} />
            <Segmented label="Entrega" options={QUICK_SALE_DELIVERY_STATUSES} value={draft.delivery} onChange={(delivery) => set({ delivery })} />
            {text('name', 'Cliente')}
            {text('phone', 'WhatsApp', { half: true, type: 'tel' })}
            <Field label="Fecha" className="half">
                {(id) => <input id={id} type="date" value={draft.date} max={formatDateKeyInStoreTz(new Date())} onChange={(event) => set({ date: event.target.value })} className={CONTROL} />}
            </Field>
            {text('email', 'Correo', { type: 'email', hint: 'Opcional.' })}
            {draft.email.trim() && <Switch label="Mandarle el recibo por correo" checked={draft.notify} onChange={(notify) => set({ notify })} />}
            <Switch label="Lleva envío" checked={draft.hasShipping} onChange={(hasShipping) => set({ hasShipping })} />
            {draft.hasShipping && (
                <>
                    {text('municipality', 'Municipio', { half: true })}
                    {text('department', 'Departamento', { half: true })}
                    {text('address', 'Dirección')}
                    <Field label="Envío cobrado" className="half">
                        {(id) => <MoneyInput id={id} value={draft.shipping} onChange={(shipping) => set({ shipping })} />}
                    </Field>
                </>
            )}
            <Field label="Descuento" className="half">
                {(id) => <MoneyInput id={id} value={draft.discount} onChange={(discount) => set({ discount })} />}
            </Field>
            <Segmented label="Cuánto pagó" options={PAID} value={draft.payFull ? 'full' : 'part'} onChange={(paid) => setPayFull(paid === 'full')} />
            {!draft.payFull && <Field label="Pagó hoy">{(id) => <MoneyInput id={id} value={draft.paid} onChange={(paid) => set({ paid })} />}</Field>}
            <PaymentFields optional value={draft.source} onChange={(source) => set({ source })} />
            {text('note', 'Nota', { hint: 'Opcional. Solo la ve el equipo.' })}
            {draft.items.length > 0 && (
                <div className="border-t border-white/[0.06]">
                    <Facts
                        items={[
                            { label: 'Total', value: formatLempiras(totals.total), strong: true },
                            totals.remaining > 0.01 && { label: 'Falta cobrar', value: formatLempiras(totals.remaining) },
                            totals.productCost > 0 && { label: 'Ganancia', value: formatLempiras(totals.profit) },
                        ]}
                    />
                    {draft.items.some(({ unitCost }) => unitCost == null) && <p className={NOTICE}>Hay un artículo sin costo: la ganancia saldrá más alta de lo que es.</p>}
                </div>
            )}
        </FormSheet>
    );
}
