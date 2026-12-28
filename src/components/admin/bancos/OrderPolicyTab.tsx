'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Save, X } from 'lucide-react';
import useToastMessage from '@/hooks/useToastMessage';
import { getShippingZones } from '@/lib/api';
import type { ShippingZone } from '@/lib/types';
import {
    MAX_CUTOFF_DAY,
    balancePercent,
    calcDeposit,
    formatLeadTime,
    orderPolicySchema,
    type OrderPolicy,
} from '@/lib/config/orderPolicy';
import { formatArrivalWindow, formatCutoff, getNextCutoff } from '@/lib/config/orderCycle';

const INPUT =
    'w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all';
const LABEL = 'block text-xs font-bold text-white mb-1.5';
const HINT = 'text-xs text-neutral-400 mt-1.5';
const EXAMPLE_TOTAL = 1000;

const formatL = (amount: number) => `L ${amount.toLocaleString('es-HN')}`;

/** Reglas del pedido: anticipo, plazo, cierres y envío. Se aplican en toda la tienda al guardar. */
export default function OrderPolicyTab() {
    const toast = useToastMessage();
    const router = useRouter();
    const [policy, setPolicy] = useState<OrderPolicy | null>(null);
    const [cutoffText, setCutoffText] = useState('');
    const [zones, setZones] = useState<ShippingZone[]>([]);
    const [department, setDepartment] = useState('');
    const [loadError, setLoadError] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetch('/api/admin/settings/order-policy')
            .then(async (res) => {
                if (!res.ok) throw new Error();
                const { policy: loaded } = (await res.json()) as { policy: OrderPolicy };
                setPolicy(loaded);
                setCutoffText(loaded.cutoffDays.join(', '));
            })
            .catch(() => setLoadError(true));
        getShippingZones().then(setZones).catch(() => setZones([]));
    }, []);

    const departments = useMemo(() => Array.from(new Set(zones.map((zone) => zone.department))).sort(), [zones]);

    if (loadError) {
        return (
            <p className="py-10 text-center text-sm text-neutral-400">
                No se pudieron cargar las reglas del pedido. Recarga la página para intentarlo de nuevo.
            </p>
        );
    }
    if (!policy) {
        return <Loader2 className="w-6 h-6 mx-auto my-10 animate-spin text-neutral-400" aria-label="Cargando" />;
    }

    const draft = {
        ...policy,
        cutoffDays: cutoffText.split(/[^\d]+/).filter(Boolean).map(Number),
    };
    const parsed = orderPolicySchema.safeParse(draft);
    const preview = parsed.success ? parsed.data : null;

    const isFree = (municipality: string) =>
        policy.freeShippingZones.some((z) => z.department === department && z.municipality === municipality);
    const available = zones.filter((z) => z.department === department && !isFree(z.municipality));

    const update = (patch: Partial<OrderPolicy>) => setPolicy({ ...policy, ...patch });

    const handleSave = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message || 'Revisa los datos');
            return;
        }
        setSaving(true);
        try {
            const res = await fetch('/api/admin/settings/order-policy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(parsed.data),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setPolicy(data.policy);
            setCutoffText(data.policy.cutoffDays.join(', '));
            toast.success('Reglas del pedido guardadas');
            router.refresh();
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudieron guardar las reglas');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form
            onSubmit={handleSave}
            className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent"
        >
            <div className="pb-3.5 border-b border-white/[0.06] mb-4">
                <h2 className="text-base font-extrabold text-white">Pedidos y envíos</h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                    Al guardar cambian el checkout, la ficha de producto, las preguntas frecuentes y las políticas. Los
                    pedidos ya creados conservan su anticipo.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label htmlFor="policy-deposit" className={LABEL}>Anticipo (%)</label>
                    <input
                        id="policy-deposit"
                        type="number"
                        min={1}
                        max={99}
                        required
                        value={policy.depositPercent || ''}
                        onChange={(e) => update({ depositPercent: Number(e.target.value) })}
                        className={INPUT}
                    />
                    <p className={HINT}>
                        {preview
                            ? `En ${formatL(EXAMPLE_TOTAL)} de productos: ${formatL(calcDeposit(EXAMPLE_TOTAL, preview))} hoy. El ${balancePercent(preview)}% restante y el envío se pagan después.`
                            : 'Entre 1 y 99.'}
                    </p>
                </div>

                <div>
                    <label htmlFor="policy-cutoffs" className={LABEL}>Días de cierre de cada mes</label>
                    <input
                        id="policy-cutoffs"
                        inputMode="numeric"
                        required
                        value={cutoffText}
                        onChange={(e) => setCutoffText(e.target.value)}
                        className={INPUT}
                    />
                    <p className={HINT}>
                        {preview
                            ? `Próximo cierre: ${formatCutoff(getNextCutoff(preview))}.`
                            : `Separados por coma, del 1 al ${MAX_CUTOFF_DAY}.`}
                    </p>
                </div>

                <fieldset>
                    <legend className={LABEL}>Plazo de llegada (semanas)</legend>
                    <div className="flex items-center gap-2">
                        <input
                            type="number"
                            min={1}
                            max={26}
                            required
                            aria-label="Mínimo de semanas"
                            value={policy.leadTimeWeeks.min || ''}
                            onChange={(e) => update({ leadTimeWeeks: { ...policy.leadTimeWeeks, min: Number(e.target.value) } })}
                            className={INPUT}
                        />
                        <span className="text-xs text-neutral-400">a</span>
                        <input
                            type="number"
                            min={1}
                            max={26}
                            required
                            aria-label="Máximo de semanas"
                            value={policy.leadTimeWeeks.max || ''}
                            onChange={(e) => update({ leadTimeWeeks: { ...policy.leadTimeWeeks, max: Number(e.target.value) } })}
                            className={INPUT}
                        />
                    </div>
                    <p className={HINT}>
                        {preview
                            ? `Hoy la ficha dice «Llega del ${formatArrivalWindow(preview)}» (${formatLeadTime(preview)} después del cierre).`
                            : 'El mínimo no puede ser mayor que el máximo.'}
                    </p>
                </fieldset>

                <div>
                    <label htmlFor="policy-shipping" className={LABEL}>Envío nacional (L)</label>
                    <input
                        id="policy-shipping"
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={policy.shippingCost}
                        onChange={(e) => update({ shippingCost: Number(e.target.value) })}
                        className={INPUT}
                    />
                    <p className={HINT}>Se cobra en todos los municipios que no tengan envío gratis.</p>
                </div>
            </div>

            <fieldset className="mt-5 pt-5 border-t border-white/[0.06]">
                <legend className="sr-only">Zonas con envío gratis</legend>
                <p className={LABEL}>Envío gratis en</p>
                {policy.freeShippingZones.length === 0 ? (
                    <p className="text-xs text-neutral-400">Ninguna zona. Todos los pedidos pagan envío.</p>
                ) : (
                    <ul className="divide-y divide-white/[0.06]">
                        {policy.freeShippingZones.map((zone) => (
                            <li
                                key={`${zone.department}-${zone.municipality}`}
                                className="flex items-center justify-between gap-3 py-1.5 text-xs sm:text-sm text-white"
                            >
                                <span>
                                    {zone.municipality} <span className="text-neutral-400">· {zone.department}</span>
                                </span>
                                <button
                                    type="button"
                                    aria-label={`Quitar ${zone.municipality}`}
                                    onClick={() => update({ freeShippingZones: policy.freeShippingZones.filter((z) => z !== zone) })}
                                    className="p-2 text-neutral-400 hover:text-white transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                    <select
                        aria-label="Departamento"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className={INPUT}
                    >
                        <option value="" className="bg-black">Elige un departamento</option>
                        {departments.map((name) => (
                            <option key={name} value={name} className="bg-black">{name}</option>
                        ))}
                    </select>
                    <select
                        aria-label="Municipio que tendrá envío gratis"
                        value=""
                        disabled={!department}
                        onChange={(e) =>
                            update({
                                freeShippingZones: [...policy.freeShippingZones, { department, municipality: e.target.value }],
                            })
                        }
                        className={`${INPUT} disabled:opacity-50`}
                    >
                        <option value="" className="bg-black">Agregar municipio</option>
                        {available.map((zone) => (
                            <option key={zone.id} value={zone.municipality} className="bg-black">{zone.municipality}</option>
                        ))}
                    </select>
                </div>
            </fieldset>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                {!parsed.success && (
                    <p role="alert" className="text-xs text-rose-400">{parsed.error.issues[0]?.message}</p>
                )}
                <button
                    type="submit"
                    disabled={saving || !parsed.success}
                    className="inline-flex items-center justify-center gap-2 bg-white text-black font-extrabold hover:bg-neutral-200 active:scale-[0.98] rounded-xl px-4 py-2.5 text-xs sm:text-sm transition-all shadow-sm disabled:opacity-50"
                >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Guardar reglas
                </button>
            </div>
        </form>
    );
}
