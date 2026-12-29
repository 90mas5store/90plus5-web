'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CreditCard, ListChecks, Loader2, MessageCircle } from 'lucide-react';
import OrderStatusBadge from '@/components/admin/OrderStatusBadge';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import { ADD_BUTTON, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { getSalesChannelLabel, isImmediateFulfillment } from '@/lib/config/salesChannels';
import { orderRef, orderWhatsAppUrl } from '@/lib/orders/customerWhatsApp';
import { formatDate } from '@/lib/utils';
import OrderStatusSheet from './OrderStatusSheet';
import { getNextLogicalStatus, isCancelledOrder, lifecycleSteps, normalizeOrderStatus, type OrderDetailData, type OrderMoney } from './types';
import { useOrderStatus } from './useOrderStatus';

interface OrderDetailHeaderProps {
    order: OrderDetailData;
    money: OrderMoney;
    /** Registrar un pago. Con destino, el pedido pasa a esa etapa al guardarlo. */
    onPay: (targetStatus?: string) => void;
    onUpdated: () => void;
}

export default function OrderDetailHeader({ order, money, onPay, onUpdated }: OrderDetailHeaderProps) {
    const [choosing, setChoosing] = useState(false);
    const { busy, moveTo } = useOrderStatus({ order, money, onPay, onUpdated });
    const cancelled = isCancelledOrder(order.status);
    const immediate = isImmediateFulfillment(order.fulfillment_type);
    const steps = lifecycleSteps(order.fulfillment_type);
    const current = steps.findIndex(({ key }) => key === normalizeOrderStatus(order.status));
    const next = cancelled ? null : getNextLogicalStatus(order.status, money.settled, order.fulfillment_type);
    const chat = orderWhatsAppUrl({ ...order, remainingBalance: money.due });
    const channel = order.sales_channel && order.sales_channel !== 'web' && getSalesChannelLabel(order.sales_channel);

    return (
        <header className="space-y-1">
            <Link href={ADMIN_ROUTES.orders} className={TEXT_BUTTON}>
                <ArrowLeft aria-hidden className="h-4 w-4" />
                Pedidos
            </Link>
            <div className={`${CARD} space-y-4`}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <h1 className="break-words text-xl font-black tracking-tight text-white sm:text-2xl md:text-3xl">{order.customer_name}</h1>
                            <OrderStatusBadge status={order.status} />
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-400 sm:text-sm" suppressHydrationWarning>
                            {[`#${orderRef(order.id)}`, formatDate(order.created_at), channel, channel && immediate && 'Entrega inmediata'].filter(Boolean).join(' · ')}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 lg:flex lg:shrink-0 lg:flex-row-reverse">
                        {next && (
                            <button type="button" disabled={busy} onClick={() => moveTo(next.key)} className={`${PRIMARY} col-span-2 min-h-12 lg:min-h-11`}>
                                {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <ArrowRight aria-hidden className="h-4 w-4" />}
                                Pasar a «{next.label}»
                            </button>
                        )}
                        {!cancelled && (
                            <button type="button" onClick={() => onPay()} className={ADD_BUTTON}>
                                <CreditCard aria-hidden className="h-4 w-4" />
                                Registrar pago
                            </button>
                        )}
                        {chat && (
                            <a href={chat} target="_blank" rel="noopener noreferrer" className={ADD_BUTTON}>
                                <MessageCircle aria-hidden className="h-4 w-4" />
                                WhatsApp
                            </a>
                        )}
                    </div>
                </div>
                <div className="border-t border-white/[0.06] pt-1">
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-neutral-400 sm:text-sm">
                            {cancelled ? 'Cancelado: no cuenta en las ventas.' : `Paso ${Math.max(current, 0) + 1} de ${steps.length}`}
                        </p>
                        <button type="button" disabled={busy} onClick={() => setChoosing(true)} className={TEXT_BUTTON}>
                            <ListChecks aria-hidden className="h-4 w-4" />
                            Cambiar etapa
                        </button>
                    </div>
                    {!cancelled && (
                        <div aria-hidden className="flex gap-1">
                            {steps.map(({ key }, index) => (
                                <span key={key} className={`h-1.5 flex-1 rounded-full ${index <= current ? 'bg-primary' : 'bg-white/[0.08]'}`} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
            {choosing && (
                <OrderStatusSheet
                    order={order}
                    settled={money.settled}
                    onClose={() => setChoosing(false)}
                    onPick={(status) => {
                        setChoosing(false);
                        moveTo(status);
                    }}
                />
            )}
        </header>
    );
}
