'use client';

import { useMemo, useState } from 'react';
import {
    Check,
    Plus,
    Search,
    Trash2,
    Users,
    Package,
    MailPlus,
    RotateCcw,
} from 'lucide-react';
import OrderStatusBadge from '@/components/admin/OrderStatusBadge';
import FluidSegmentedControl from './FluidSegmentedControl';
import {
    ACTIVE_ORDER_STATUSES,
    type AudienceCustomerRow,
    type AudienceOrderRow,
    type AudienceSource,
    type CampaignType,
    type CommunicationRecipientInput,
} from '@/lib/communications/types';

interface AudienceSelectorProps {
    orders: AudienceOrderRow[];
    customers: AudienceCustomerRow[];
    campaignType: CampaignType;
    audienceSource: AudienceSource;
    onAudienceSourceChange: (source: AudienceSource) => void;
    selectedRecipients: CommunicationRecipientInput[];
    onSelectedRecipientsChange: (recipients: CommunicationRecipientInput[]) => void;
    followupLabel: string | null;
    onClearFollowup: () => void;
    loading: boolean;
}

type OrderQuickFilter = 'active' | 'processing' | 'in_transit' | 'deposit_paid' | 'delayed_3w' | 'delayed_5w' | 'all';
type CustomerQuickFilter = 'all' | 'VIP_LEGEND' | 'LOYAL_FAN' | 'STARTER_FAN';

const ORDER_FILTERS: { key: OrderQuickFilter; label: string }[] = [
    { key: 'active', label: 'Activos' },
    { key: 'delayed_3w', label: '+3 semanas' },
    { key: 'delayed_5w', label: '+5 semanas' },
    { key: 'processing', label: 'En proveedor' },
    { key: 'in_transit', label: 'En tránsito' },
    { key: 'deposit_paid', label: 'Anticipo' },
    { key: 'all', label: 'Todos' },
];

const CUSTOMER_FILTERS: { key: CustomerQuickFilter; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'VIP_LEGEND', label: 'VIP Legends' },
    { key: 'LOYAL_FAN', label: 'Loyal Fans' },
    { key: 'STARTER_FAN', label: 'Primeros pedidos' },
];

function recipientKey(email: string, orderId?: string | null): string {
    return `${email.trim().toLowerCase()}::${orderId || ''}`;
}

export default function AudienceSelector({
    orders,
    customers,
    campaignType,
    audienceSource,
    onAudienceSourceChange,
    selectedRecipients,
    onSelectedRecipientsChange,
    followupLabel,
    onClearFollowup,
    loading,
}: AudienceSelectorProps) {
    const [orderFilter, setOrderFilter] = useState<OrderQuickFilter>('active');
    const [customerFilter, setCustomerFilter] = useState<CustomerQuickFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [manualEmailsText, setManualEmailsText] = useState('');
    const [manualDefaultName, setManualDefaultName] = useState('');

    const selectedKeySet = useMemo(() => {
        const set = new Set<string>();
        for (const r of selectedRecipients) {
            set.add(recipientKey(r.email, r.orderId));
        }
        return set;
    }, [selectedRecipients]);

    const filteredOrders = useMemo(() => {
        const activeSet = new Set<string>(ACTIVE_ORDER_STATUSES);
        const q = searchQuery.trim().toLowerCase();

        return orders.filter((order) => {
            const st = order.status.toLowerCase();
            if (orderFilter === 'active' && !activeSet.has(order.status) && !activeSet.has(st)) {
                return false;
            }
            if (orderFilter === 'processing' && st !== 'processing') return false;
            if (
                orderFilter === 'in_transit' &&
                st !== 'in_transit' &&
                st !== 'shipped_to_hn' &&
                st !== 'in_customs'
            ) {
                return false;
            }
            if (
                orderFilter === 'deposit_paid' &&
                st !== 'deposit_paid' &&
                st !== 'payment_verified'
            ) {
                return false;
            }
            if (
                orderFilter === 'delayed_3w' &&
                (!activeSet.has(order.status) || order.weeksElapsed < 3)
            ) {
                return false;
            }
            if (
                orderFilter === 'delayed_5w' &&
                (!activeSet.has(order.status) || order.weeksElapsed < 5)
            ) {
                return false;
            }

            if (q) {
                const haystack = `${order.customerName} ${order.customerEmail} ${order.id} ${order.itemsSummary}`.toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [orders, orderFilter, searchQuery]);

    const filteredCustomers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return customers.filter((customer) => {
            if (customerFilter !== 'all' && customer.loyaltyTier !== customerFilter) {
                return false;
            }
            if (q) {
                const haystack = `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [customers, customerFilter, searchQuery]);

    const toggleRecipient = (candidate: CommunicationRecipientInput) => {
        const key = recipientKey(candidate.email, candidate.orderId);
        if (selectedKeySet.has(key)) {
            onSelectedRecipientsChange(
                selectedRecipients.filter((r) => recipientKey(r.email, r.orderId) !== key)
            );
        } else {
            onSelectedRecipientsChange([
                ...selectedRecipients,
                {
                    email: candidate.email.trim().toLowerCase(),
                    name: candidate.name.trim() || 'Cliente',
                    orderId: candidate.orderId ?? null,
                },
            ]);
        }
    };

    const selectAllVisibleOrders = () => {
        const nextMap = new Map<string, CommunicationRecipientInput>();
        for (const r of selectedRecipients) {
            nextMap.set(recipientKey(r.email, r.orderId), r);
        }
        for (const order of filteredOrders) {
            if (campaignType === 'marketing' && order.isUnsubscribed) continue;
            const item: CommunicationRecipientInput = {
                email: order.customerEmail,
                name: order.customerName,
                orderId: campaignType === 'transactional' ? order.id : null,
            };
            nextMap.set(recipientKey(item.email, item.orderId), item);
        }
        onSelectedRecipientsChange(Array.from(nextMap.values()));
    };

    const selectAllVisibleCustomers = () => {
        const nextMap = new Map<string, CommunicationRecipientInput>();
        for (const r of selectedRecipients) {
            nextMap.set(recipientKey(r.email, r.orderId), r);
        }
        for (const customer of filteredCustomers) {
            if (campaignType === 'marketing' && customer.isUnsubscribed) continue;
            const item: CommunicationRecipientInput = {
                email: customer.email,
                name: customer.name,
                orderId: null,
            };
            nextMap.set(recipientKey(item.email, item.orderId), item);
        }
        onSelectedRecipientsChange(Array.from(nextMap.values()));
    };

    const handleAddManualEmails = () => {
        const tokens = manualEmailsText
            .split(/[\n,;]+/)
            .map((entry) => entry.trim())
            .filter(Boolean);

        if (tokens.length === 0) return;

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const nextMap = new Map<string, CommunicationRecipientInput>();
        for (const r of selectedRecipients) {
            nextMap.set(recipientKey(r.email, r.orderId), r);
        }

        let added = 0;
        for (const token of tokens) {
            // Soporta "Nombre <correo@dominio.com>" o "correo@dominio.com"
            const angleMatch = token.match(/^(.+?)\s*<([^>]+)>$/);
            const rawEmail = (angleMatch ? angleMatch[2] : token).trim().toLowerCase();
            const rawName = (angleMatch ? angleMatch[1] : manualDefaultName).trim() || 'Cliente';

            if (!emailRegex.test(rawEmail)) continue;
            const key = recipientKey(rawEmail, null);
            if (!nextMap.has(key)) {
                nextMap.set(key, { email: rawEmail, name: rawName, orderId: null });
                added += 1;
            }
        }

        if (added > 0) {
            onSelectedRecipientsChange(Array.from(nextMap.values()));
            setManualEmailsText('');
            setManualDefaultName('');
        }
    };

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-4">
            {/* Subheader */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06]">
                <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                        1. Destinatarios
                    </h2>
                    <p className="text-xs text-neutral-400 mt-0.5">
                        {selectedRecipients.length === 0
                            ? 'Elige pedidos, segmentos de clientes o correos manuales.'
                            : `${selectedRecipients.length} destinatario${selectedRecipients.length === 1 ? '' : 's'} seleccionado${selectedRecipients.length === 1 ? '' : 's'}`}
                    </p>
                </div>

                {selectedRecipients.length > 0 && (
                    <button
                        type="button"
                        onClick={() => {
                            onSelectedRecipientsChange([]);
                            if (followupLabel) onClearFollowup();
                        }}
                        className="self-start sm:self-auto text-xs font-semibold text-neutral-400 hover:text-white transition-colors cursor-pointer"
                    >
                        Limpiar selección
                    </button>
                )}
            </div>

            {/* Banner cuando viene de "Re-contactar grupo" */}
            {followupLabel && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs">
                    <div className="text-amber-300">
                        <span className="font-bold">Seguimiento activo:</span> cargaste el grupo de &ldquo;{followupLabel}&rdquo;. Puedes ajustar destinatarios si deseas.
                    </div>
                    <button
                        type="button"
                        onClick={onClearFollowup}
                        className="inline-flex items-center gap-1 text-amber-200 hover:text-white font-semibold shrink-0 cursor-pointer"
                    >
                        <RotateCcw className="w-3 h-3" />
                        <span>Desvincular</span>
                    </button>
                </div>
            )}

            {/* Selector de fuente con física de resorte Apple Design */}
            <FluidSegmentedControl
                layoutId="comm-audience-source-thumb"
                ariaLabel="Fuente de destinatarios"
                value={audienceSource === 'followup' ? 'orders' : audienceSource}
                onChange={(next) => onAudienceSourceChange(next)}
                options={[
                    { value: 'orders', label: 'Por pedidos', icon: <Package className="w-3.5 h-3.5" /> },
                    { value: 'customers', label: 'Clientes', icon: <Users className="w-3.5 h-3.5" /> },
                    { value: 'manual', label: 'Manual', icon: <MailPlus className="w-3.5 h-3.5" /> },
                ]}
            />

            {/* MODO 1: POR PEDIDOS */}
            {(audienceSource === 'orders' || audienceSource === 'followup') && (
                <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Buscar por cliente, correo, #pedido o camiseta..."
                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-9 pr-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                            />
                        </div>
                        <select
                            aria-label="Filtrar pedidos"
                            value={orderFilter}
                            onChange={(e) => setOrderFilter(e.target.value as OrderQuickFilter)}
                            className="bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all shrink-0"
                        >
                            {ORDER_FILTERS.map((f) => (
                                <option key={f.key} value={f.key} className="bg-[#0a0c10]">
                                    {f.label}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={selectAllVisibleOrders}
                            disabled={filteredOrders.length === 0}
                            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 active:scale-[0.98] text-xs font-semibold text-neutral-200 hover:text-white transition-all cursor-pointer disabled:opacity-40 shrink-0"
                        >
                            Seleccionar ({filteredOrders.length})
                        </button>
                    </div>

                    {/* Lista de pedidos */}
                    <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
                        {loading ? (
                            <p className="text-xs text-neutral-500 py-8 text-center">
                                Cargando pedidos...
                            </p>
                        ) : filteredOrders.length === 0 ? (
                            <p className="text-xs text-neutral-500 py-8 text-center">
                                No hay pedidos con correo que coincidan con este filtro.
                            </p>
                        ) : (
                            filteredOrders.map((order) => {
                                const effectiveOrderId =
                                    campaignType === 'transactional' ? order.id : null;
                                const checked = selectedKeySet.has(
                                    recipientKey(order.customerEmail, effectiveOrderId)
                                );
                                const blockedMarketing =
                                    campaignType === 'marketing' && order.isUnsubscribed;

                                return (
                                    <button
                                        key={order.id}
                                        type="button"
                                        disabled={blockedMarketing}
                                        onClick={() =>
                                            toggleRecipient({
                                                email: order.customerEmail,
                                                name: order.customerName,
                                                orderId: effectiveOrderId,
                                            })
                                        }
                                        className={`w-full text-left py-3 px-2 flex items-start gap-3 transition-colors cursor-pointer ${
                                            checked ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                                        } ${blockedMarketing ? 'opacity-45 cursor-not-allowed' : ''}`}
                                    >
                                        <span
                                            className={`mt-0.5 w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                                                checked
                                                    ? 'bg-white border-white text-black'
                                                    : 'border-white/20 bg-black/40'
                                            }`}
                                        >
                                            {checked && <Check className="w-3 h-3 stroke-[3]" />}
                                        </span>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="text-xs sm:text-sm font-bold text-white truncate">
                                                    {order.customerName}
                                                </span>
                                                <OrderStatusBadge status={order.status} />
                                            </div>
                                            <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
                                                <span className="font-mono text-neutral-300">
                                                    #{order.id.slice(0, 8).toUpperCase()}
                                                </span>
                                                {' · '}
                                                {order.customerEmail}
                                                {' · '}
                                                <span
                                                    className={
                                                        order.weeksElapsed >= 5
                                                            ? 'text-amber-400 font-semibold'
                                                            : ''
                                                    }
                                                >
                                                    {order.weeksElapsed === 0
                                                        ? 'esta semana'
                                                        : `hace ${order.weeksElapsed} sem`}
                                                </span>
                                            </p>
                                            <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                                                {order.itemsSummary}
                                                {blockedMarketing ? ' · Dado de baja de promociones' : ''}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* MODO 2: CLIENTES */}
            {audienceSource === 'customers' && (
                <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Buscar cliente por nombre o correo..."
                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-9 pr-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                            />
                        </div>
                        <select
                            aria-label="Filtrar nivel de cliente"
                            value={customerFilter}
                            onChange={(e) => setCustomerFilter(e.target.value as CustomerQuickFilter)}
                            className="bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all shrink-0"
                        >
                            {CUSTOMER_FILTERS.map((f) => (
                                <option key={f.key} value={f.key} className="bg-[#0a0c10]">
                                    {f.label}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={selectAllVisibleCustomers}
                            disabled={filteredCustomers.length === 0}
                            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 active:scale-[0.98] text-xs font-semibold text-neutral-200 hover:text-white transition-all cursor-pointer disabled:opacity-40 shrink-0"
                        >
                            Seleccionar ({filteredCustomers.length})
                        </button>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
                        {loading ? (
                            <p className="text-xs text-neutral-500 py-8 text-center">
                                Cargando clientes...
                            </p>
                        ) : filteredCustomers.length === 0 ? (
                            <p className="text-xs text-neutral-500 py-8 text-center">
                                No hay clientes que coincidan con este filtro.
                            </p>
                        ) : (
                            filteredCustomers.map((customer) => {
                                const checked = selectedKeySet.has(
                                    recipientKey(customer.email, null)
                                );
                                const blockedMarketing =
                                    campaignType === 'marketing' && customer.isUnsubscribed;

                                const tierLabel =
                                    customer.loyaltyTier === 'VIP_LEGEND'
                                        ? 'VIP Legend'
                                        : customer.loyaltyTier === 'LOYAL_FAN'
                                          ? 'Loyal Fan'
                                          : 'Aficionado';

                                return (
                                    <button
                                        key={customer.email}
                                        type="button"
                                        disabled={blockedMarketing}
                                        onClick={() =>
                                            toggleRecipient({
                                                email: customer.email,
                                                name: customer.name,
                                                orderId: null,
                                            })
                                        }
                                        className={`w-full text-left py-3 px-2 flex items-start gap-3 transition-colors cursor-pointer ${
                                            checked ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                                        } ${blockedMarketing ? 'opacity-45 cursor-not-allowed' : ''}`}
                                    >
                                        <span
                                            className={`mt-0.5 w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                                                checked
                                                    ? 'bg-white border-white text-black'
                                                    : 'border-white/20 bg-black/40'
                                            }`}
                                        >
                                            {checked && <Check className="w-3 h-3 stroke-[3]" />}
                                        </span>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs sm:text-sm font-bold text-white truncate">
                                                    {customer.name}
                                                </span>
                                                <span className="text-[11px] font-semibold text-neutral-400 shrink-0">
                                                    {tierLabel}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
                                                {customer.email} · {customer.totalOrders} ped. · {customer.totalJerseys} prendas
                                                {blockedMarketing ? ' · Dado de baja' : ''}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* MODO 3: MANUAL */}
            {audienceSource === 'manual' && (
                <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                            type="text"
                            value={manualDefaultName}
                            onChange={(e) => setManualDefaultName(e.target.value)}
                            placeholder="Nombre por defecto (opcional)"
                            className="bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                        />
                        <div className="sm:col-span-2 flex gap-2">
                            <input
                                type="text"
                                value={manualEmailsText}
                                onChange={(e) => setManualEmailsText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddManualEmails();
                                    }
                                }}
                                placeholder="cliente@correo.com o Nombre <cliente@correo.com> (varios separados por coma)"
                                className="flex-1 bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                            />
                            <button
                                type="button"
                                onClick={handleAddManualEmails}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/15 active:scale-[0.98] text-xs font-bold text-white transition-all cursor-pointer shrink-0"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Agregar</span>
                            </button>
                        </div>
                    </div>
                    <p className="text-[11px] text-neutral-500">
                        Puedes pegar varios correos separados por comas o usar el formato <code className="text-neutral-300">Juan Pérez &lt;juan@correo.com&gt;</code>.
                    </p>
                </div>
            )}

            {/* Resumen compacto de seleccionados (sin saturación de cajas) */}
            {selectedRecipients.length > 0 && (
                <div className="pt-2 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Lista de envío ({selectedRecipients.length})
                    </p>
                    <div className="max-h-36 overflow-y-auto divide-y divide-white/[0.06]">
                        {selectedRecipients.map((r) => {
                            const key = recipientKey(r.email, r.orderId);
                            return (
                                <div
                                    key={key}
                                    className="py-1.5 flex items-center justify-between gap-2 text-xs"
                                >
                                    <div className="min-w-0 truncate">
                                        <span className="font-semibold text-white">{r.name}</span>
                                        <span className="text-neutral-400"> · {r.email}</span>
                                        {r.orderId && (
                                            <span className="text-neutral-500 font-mono">
                                                {' '}· #{r.orderId.slice(0, 8).toUpperCase()}
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => toggleRecipient(r)}
                                        className="p-1 text-neutral-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                                        aria-label={`Quitar a ${r.email}`}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
}
