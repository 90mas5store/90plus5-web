'use client';

import Link from 'next/link';
import { Loader2, Mail, MessageCircle, Package } from 'lucide-react';
import CopyButton from '@/components/admin/CopyButton';
import { PRIMARY } from '@/components/admin/surfaces';
import Facts from '@/components/admin/ui/Facts';
import Sheet from '@/components/admin/ui/Sheet';
import { ADD_BUTTON, HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { formatLempiras } from '@/lib/accounting/report';
import { LOYALTY } from '@/lib/config/loyalty';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { customerWhatsAppUrl } from '@/lib/orders/customerWhatsApp';
import type { TopBuyer } from '@/lib/orders/loyalty';
import { formatDate } from '@/lib/utils';
import { customerReward, shirtsLabel } from './labels';
import { useReward } from './useReward';

export default function CustomerSheet({ customer, onClose }: { customer: TopBuyer; onClose: () => void }) {
    const { code, busy, createOnly, send } = useReward(customer);
    const chat = customerWhatsAppUrl(customer);
    const facts = [
        { label: 'Compró', value: `${shirtsLabel(customer.totalJerseys)} en ${customer.totalOrders === 1 ? '1 pedido' : `${customer.totalOrders} pedidos`}` },
        { label: 'Gastó', value: formatLempiras(customer.totalSpent) },
        { label: 'Último pedido', value: formatDate(customer.lastOrderDate, false) },
        { label: 'Premio', value: customerReward(customer) },
    ];
    return (
        <Sheet
            title={customer.name}
            onClose={onClose}
            footer={
                <button type="button" onClick={send} disabled={!!busy} className={`${PRIMARY} min-h-12 w-full`}>
                    {busy === 'send' ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Mail aria-hidden className="h-4 w-4" />}
                    {code ? 'Enviarle el cupón por correo' : `Enviarle un cupón de ${LOYALTY.rewardPct}%`}
                </button>
            }
        >
            <div className="overflow-y-auto px-5">
                <p className="break-words text-xs text-neutral-400">{[customer.email, customer.phone].filter(Boolean).join(' · ')}</p>
                <div className="mt-3 border-y border-white/[0.06]">
                    <Facts items={facts} />
                </div>
                <div className="grid grid-cols-2 gap-2 py-4">
                    {chat && (
                        <a href={chat} target="_blank" rel="noopener noreferrer" className={ADD_BUTTON}>
                            <MessageCircle aria-hidden className="h-4 w-4" />
                            WhatsApp
                        </a>
                    )}
                    <Link href={`${ADMIN_ROUTES.orders}?${new URLSearchParams({ q: customer.email })}`} onClick={onClose} className={ADD_BUTTON}>
                        <Package aria-hidden className="h-4 w-4" />
                        Sus pedidos
                    </Link>
                </div>
                {code ? (
                    <div className="flex items-center justify-between gap-3">
                        <p className="min-w-0 break-words text-sm font-bold text-white">{code}</p>
                        <CopyButton text={code} />
                    </div>
                ) : (
                    <button type="button" onClick={createOnly} disabled={!!busy} className={TEXT_BUTTON}>
                        {busy === 'create' && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
                        Solo crear el cupón
                    </button>
                )}
                <p className={HINT}>Vale {LOYALTY.rewardPct}% y se usa una vez.</p>
            </div>
        </Sheet>
    );
}
