'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { FileDown, Loader2 } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import CountTabs from '@/components/admin/ui/CountTabs';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SearchInput from '@/components/admin/ui/SearchInput';
import { setItemsReceived } from '@/app/admin/shirt-actions';
import useToastMessage from '@/hooks/useToastMessage';
import { downloadFactorySheet } from '@/lib/orders/factorySheet';
import {
    groupByModel, groupByOrder, previewArrival, receivedTotals, searchShirts, SHIRT_PLACES,
    type PendingShirt, type ShirtPlace,
} from '@/lib/orders/pendingShirts';
import ShirtModelGroup from './ShirtModelGroup';
import ReadyOrderGroup from './ReadyOrderGroup';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function confirmMessage(all: PendingShirt[], chosen: PendingShirt[]): string {
    const { complete, waiting } = previewArrival(all, chosen);
    const parts: string[] = [];
    if (complete.length > 0) {
        parts.push(
            `${complete.length === 1 ? 'Se completa el pedido de' : `Se completan ${complete.length} pedidos:`} ${complete.join(', ')}. ` +
            `Pasa${complete.length === 1 ? '' : 'n'} a «Listo para entrega» y ${complete.length === 1 ? 'le llega' : 'a cada cliente le llega'} el correo.`
        );
    }
    if (waiting > 0) parts.push(`${plural(waiting, 'pedido sigue', 'pedidos siguen')} esperando otras camisas; por ahora no se le${waiting === 1 ? '' : 's'} avisa.`);
    return parts.join(' ');
}

interface ShirtsViewProps {
    shirts: PendingShirt[];
    errorMessage?: string | null;
}

export default function ShirtsView({ shirts, errorMessage }: ShirtsViewProps) {
    const router = useRouter();
    const toast = useToastMessage();
    const byPlace = useMemo(
        () => Object.fromEntries(SHIRT_PLACES.map((p) => [p.id, shirts.filter((s) => s.place === p.id)])) as Record<ShirtPlace, PendingShirt[]>,
        [shirts]
    );
    const [place, setPlace] = useState<ShirtPlace>(() => (['llegar', 'pedir', 'mano'] as const).find((p) => byPlace[p].length > 0) ?? 'llegar');
    const [term, setTerm] = useState('');
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [confirming, setConfirming] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [refreshing, startRefresh] = useTransition();
    const busy = saving || refreshing;

    if (errorMessage) {
        return (
            <div role="alert" className={CARD}>
                <ListEmpty title="No se pudieron cargar las camisas">Actualizá la página para probar de nuevo.</ListEmpty>
            </div>
        );
    }

    const current = SHIRT_PLACES.find((p) => p.id === place)!;
    const visible = searchShirts(byPlace[place], term);
    const chosen = byPlace[place].filter((s) => selected.has(s.key));

    const changePlace = (next: ShirtPlace) => {
        setPlace(next);
        setSelected(new Set());
    };

    const toggle = (keys: string[]) =>
        setSelected((prev) => {
            const next = new Set(prev);
            keys.forEach((k) => (next.has(k) ? next.delete(k) : next.add(k)));
            return next;
        });

    const save = async (items: { id: string; received: number }[], undo: boolean) => {
        setSaving(true);
        const result = await setItemsReceived(items, undo).catch(() => ({ success: false as const, error: 'Se cortó la conexión. Actualizá la página para ver si se guardó.' }));
        setSaving(false);
        if (!result.success) return void toast.error(result.error ?? 'No se pudo guardar.');

        setSelected(new Set());
        startRefresh(() => router.refresh());
        if (undo) return void toast.success('Volvió a «Por llegar»');
        const { completed = 0, notEmailed = [] } = result as { completed?: number; notEmailed?: string[] };
        toast.success(completed > 0 ? `Guardado · ${plural(completed, 'pedido listo', 'pedidos listos')} para entregar` : 'Guardado');
        if (notEmailed.length > 0) toast.warning(`No se pudo enviar el correo a: ${notEmailed.join(', ')}. Avisales vos.`);
    };

    const download = async () => {
        setDownloading(true);
        try {
            const name = current.label.toLowerCase().replace(/\s+/g, '-');
            await downloadFactorySheet(groupByModel(visible).flatMap((g) => g.shirts), `camisas-${name}-${new Date().toLocaleDateString('en-CA')}`);
        } catch (err) {
            console.error('[camisas] excel', err);
            toast.error('No se pudo crear el Excel.');
        } finally {
            setDownloading(false);
        }
    };

    return (
        <>
            <div className="space-y-4 sm:space-y-6">
                <CountTabs
                    label="Dónde están las camisas"
                    tabs={SHIRT_PLACES.map(({ id, label }) => ({ key: id, label, count: byPlace[id].length }))}
                    active={place}
                    onChange={(key) => changePlace(key as ShirtPlace)}
                    columns="grid-cols-3"
                />

                <div className={CARD}>
                    <div className="flex items-center gap-2 pb-3.5 border-b border-white/[0.06] mb-4">
                        <SearchInput value={term} onChange={setTerm} placeholder="Equipo, talla o cliente" className="min-w-0 flex-1" />
                        {place !== 'mano' && (
                            <button type="button" onClick={download} disabled={downloading || visible.length === 0} aria-label="Descargar la lista en Excel" className={`${SECONDARY} min-h-[44px] shrink-0 disabled:opacity-50`}>
                                {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
                                Excel
                            </button>
                        )}
                    </div>

                    {visible.length === 0 ? (
                        <ListEmpty title={term ? 'Ninguna camisa con esa búsqueda' : current.empty} />
                    ) : place === 'mano' ? (
                        <div className="divide-y divide-white/[0.06]">
                            {groupByOrder(visible).map((group) => (
                                <ReadyOrderGroup
                                    key={group.key}
                                    group={group}
                                    missing={shirts.filter((s) => s.orderId === group.key && s.place !== 'mano').length}
                                    busy={busy}
                                    onUndo={(shirt) => save([{ id: shirt.itemId, received: shirt.itemReceived - 1 }], true)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="divide-y divide-white/[0.06]">
                            {groupByModel(visible).map((group) => (
                                <ShirtModelGroup key={group.key} group={group} selected={selected} onToggle={toggle} />
                            ))}
                        </div>
                    )}

                    {place !== 'mano' && byPlace[place].length > 0 && (
                        <div className="mt-4 pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-xs text-neutral-400">
                                {chosen.length === 0 ? 'Tocá las camisas que llegaron y marcalas juntas.' : `${plural(chosen.length, 'camisa elegida', 'camisas elegidas')}.`}
                            </p>
                            <button type="button" disabled={chosen.length === 0 || busy} onClick={() => setConfirming(true)} className={`${PRIMARY} min-h-[48px] w-full sm:w-auto`}>
                                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                                {chosen.length === 0 ? 'Marcar que llegaron' : `Marcar que ${chosen.length === 1 ? 'llegó 1' : `llegaron ${chosen.length}`}`}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={confirming}
                danger={false}
                title={chosen.length === 1 ? '¿Llegó esta camisa?' : `¿Llegaron estas ${chosen.length} camisas?`}
                message={confirmMessage(shirts, chosen)}
                confirmLabel="Sí, llegaron"
                onConfirm={() => save(receivedTotals(chosen), false)}
                onCancel={() => setConfirming(false)}
            />
        </>
    );
}
