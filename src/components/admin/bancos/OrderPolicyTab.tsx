'use client';

import { useRouter } from 'next/navigation';
import { CARD, CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormFooter from '@/components/admin/ui/FormFooter';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { HINT, LABEL } from '@/components/admin/ui/styles';
import { useSettingsForm } from '@/hooks/useSettingsForm';
import { formatArrivalWindow, formatCutoff, getNextCutoff } from '@/lib/config/orderCycle';
import { MAX_CUTOFF_DAY, balancePercent, calcDeposit, formatLeadTime, orderPolicySchema, type OrderPolicy } from '@/lib/config/orderPolicy';
import { formatCurrency } from '@/lib/utils';
import FreeShippingField from './FreeShippingField';

const EXAMPLE_TOTAL = 1000;

interface PolicyForm {
    policy: OrderPolicy | null;
    /** Se escribe como texto para poder poner la coma. */
    cutoffs: string;
}

/** Anticipo, plazo, cierres y envío. Se aplican en toda la tienda al guardar. */
export default function OrderPolicyTab() {
    const router = useRouter();
    const { form, setForm, state, saving, updatedAt, load, save } = useSettingsForm<PolicyForm>({
        endpoint: '/api/admin/settings/order-policy',
        initial: { policy: null, cutoffs: '' },
        read: ({ policy }) => ({ policy, cutoffs: policy.cutoffDays.join(', ') }),
        saved: 'Reglas del pedido guardadas',
    });
    const { policy, cutoffs } = form;
    const set = (change: Partial<OrderPolicy>) => setForm((prev) => ({ ...prev, policy: { ...prev.policy, ...change } }));

    const parsed = orderPolicySchema.safeParse({ ...policy, cutoffDays: cutoffs.split(/[^\d]+/).filter(Boolean).map(Number) });
    const preview = parsed.success ? parsed.data : null;

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (preview && (await save(preview))) {
            setForm({ policy: preview, cutoffs: preview.cutoffDays.join(', ') });
            router.refresh();
        }
    };

    return (
        <section className={CARD}>
            <SectionHeader
                title="Reglas del pedido"
                description="Cambian la compra, la ficha de cada camisa, las preguntas frecuentes y las políticas. Los pedidos ya hechos conservan su anticipo."
            />
            {state === 'loading' && <ListLoading label="Cargando las reglas" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && policy && (
                <form onSubmit={submit} className="grid gap-5">
                    <div className="grid gap-5 md:grid-cols-2">
                        <Field
                            label="Anticipo (%)"
                            hint={
                                preview
                                    ? `De ${formatCurrency(EXAMPLE_TOTAL)} en camisas, ${formatCurrency(calcDeposit(EXAMPLE_TOTAL, preview))} hoy. El ${balancePercent(preview)}% restante y el envío se pagan después.`
                                    : 'Entre 1 y 99.'
                            }
                        >
                            {(id) => <input id={id} type="number" min={1} max={99} required value={policy.depositPercent || ''} onChange={(event) => set({ depositPercent: Number(event.target.value) })} className={CONTROL} />}
                        </Field>
                        <Field label="Días de cierre de cada mes" hint={preview ? `Próximo cierre: ${formatCutoff(getNextCutoff(preview))}.` : `Separados por coma, del 1 al ${MAX_CUTOFF_DAY}.`}>
                            {(id) => <input id={id} required value={cutoffs} onChange={(event) => setForm((prev) => ({ ...prev, cutoffs: event.target.value }))} className={CONTROL} />}
                        </Field>
                        <fieldset className="min-w-0 space-y-1.5">
                            <legend className={LABEL}>Plazo de llegada, en semanas</legend>
                            <div className="flex items-center gap-2">
                                <input
                                    type="number"
                                    min={1}
                                    max={26}
                                    required
                                    aria-label="Mínimo de semanas"
                                    value={policy.leadTimeWeeks.min || ''}
                                    onChange={(event) => set({ leadTimeWeeks: { ...policy.leadTimeWeeks, min: Number(event.target.value) } })}
                                    className={CONTROL}
                                />
                                <span className="text-xs text-neutral-400">a</span>
                                <input
                                    type="number"
                                    min={1}
                                    max={26}
                                    required
                                    aria-label="Máximo de semanas"
                                    value={policy.leadTimeWeeks.max || ''}
                                    onChange={(event) => set({ leadTimeWeeks: { ...policy.leadTimeWeeks, max: Number(event.target.value) } })}
                                    className={CONTROL}
                                />
                            </div>
                            <p className={HINT}>
                                {preview
                                    ? `Hoy la ficha dice «Llega del ${formatArrivalWindow(preview)}» (${formatLeadTime(preview)} después del cierre).`
                                    : 'El mínimo no puede ser mayor que el máximo.'}
                            </p>
                        </fieldset>
                        <Field label="Envío nacional (L)" hint="Se cobra en los municipios que no tengan envío gratis.">
                            {(id) => <input id={id} type="number" min={0} step="0.01" required value={policy.shippingCost} onChange={(event) => set({ shippingCost: Number(event.target.value) })} className={CONTROL} />}
                        </Field>
                    </div>
                    <FreeShippingField value={policy.freeShippingZones} onChange={(freeShippingZones) => set({ freeShippingZones })} />
                    <FormFooter saving={saving} disabled={!preview} updatedAt={updatedAt}>
                        {parsed.success === false && (
                            <p role="alert" className="text-xs text-rose-400">
                                {parsed.error.issues[0]?.message}
                            </p>
                        )}
                    </FormFooter>
                </form>
            )}
        </section>
    );
}
