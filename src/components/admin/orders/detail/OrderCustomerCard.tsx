'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
    Mail,
    Phone,
    MapPin,
    MessageCircle,
    Copy,
    Check,
    ExternalLink,
    Pencil,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { OrderDetailData, buildContextualWhatsAppUrl, isCancelledOrder } from './types';

export interface OrderCustomerCardProps {
    order: OrderDetailData;
    remainingBalance: number;
    shippingCost: number;
    onEditShipping: () => void;
}

export default function OrderCustomerCard({
    order,
    remainingBalance,
    shippingCost,
    onEditShipping,
}: OrderCustomerCardProps) {
    const [copiedAddr, setCopiedAddr] = useState(false);
    const cancelled = isCancelledOrder(order.status);

    const fullAddress = [
        order.shipping_address,
        order.shipping_municipality,
        order.shipping_department,
    ]
        .filter(Boolean)
        .join(', ');

    const whatsappUrl = buildContextualWhatsAppUrl({
        id: order.id,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        status: order.status,
        remainingBalance,
    });

    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${fullAddress}, Honduras`
    )}`;

    const handleCopyAddress = () => {
        const textToCopy = `${order.customer_name}\nTel: ${order.customer_phone}\n${fullAddress}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedAddr(true);
        toast.success('Datos de envío copiados');
        setTimeout(() => setCopiedAddr(false), 2000);
    };

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-5 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-5">
            {/* Subheader limpio */}
            <div className="pb-3.5 border-b border-white/[0.06]">
                <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                    Cliente y Envío
                </h2>
            </div>

            {/* Bloque 1: Contacto (agrupado por proximidad) */}
            <div className="space-y-2.5">
                <p className="text-base font-extrabold text-white leading-tight">{order.customer_name}</p>

                <div className="space-y-1.5 text-xs">
                    {order.customer_phone && (
                        <a
                            href={`tel:${order.customer_phone}`}
                            className="flex items-center gap-2 text-neutral-300 hover:text-white transition-colors font-mono"
                        >
                            <Phone className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                            <span>{order.customer_phone}</span>
                        </a>
                    )}
                    {order.customer_email && (
                        <a
                            href={`mailto:${order.customer_email}`}
                            className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors min-w-0"
                        >
                            <Mail className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                            <span className="truncate">{order.customer_email}</span>
                        </a>
                    )}
                    {!order.customer_phone && !order.customer_email && (
                        <p className="text-neutral-500">Sin datos de contacto registrados</p>
                    )}
                </div>

                {/* Acciones de contacto: 1 principal (WhatsApp) + enlaces secundarios */}
                {(order.customer_phone || order.customer_email) && (
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                        {order.customer_phone && (
                            <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold active:scale-[0.98] transition-all"
                            >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                            </a>
                        )}
                        {order.customer_phone && (
                            <a
                                href={`tel:${order.customer_phone}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-white transition-colors py-1"
                            >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Llamar</span>
                            </a>
                        )}
                        {order.customer_email && (
                            <Link
                                href={`/admin/comunicaciones?orderId=${order.id}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-white transition-colors py-1"
                            >
                                <Mail className="w-3.5 h-3.5" />
                                <span>Enviar correo</span>
                            </Link>
                        )}
                    </div>
                )}
            </div>

            {/* Bloque 2: Dirección + Tarifa de Envío (agrupados por proximidad, sin cajas anidadas) */}
            <div className="pt-4 border-t border-white/[0.06] space-y-3">
                <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0 text-xs sm:text-sm">
                        <p className="font-bold text-white leading-snug">
                            {order.shipping_address || 'Retiro en persona'}
                        </p>
                        {(order.shipping_municipality || order.shipping_department) && (
                            <p className="text-neutral-400 text-xs mt-0.5">
                                {[order.shipping_municipality, order.shipping_department].filter(Boolean).join(', ')}
                            </p>
                        )}
                    </div>
                </div>

                {/* Tarifa de envío y su control Editar en el mismo renglón */}
                <div className="flex items-center justify-between gap-2 text-xs pl-6">
                    <span className="text-neutral-400">
                        Costo de envío:{' '}
                        <strong className="font-mono text-white">
                            {shippingCost > 0 ? `L ${shippingCost.toLocaleString('es-HN')}` : 'Gratis'}
                        </strong>
                    </span>
                    {!cancelled && (
                        <button
                            type="button"
                            onClick={onEditShipping}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-400 hover:text-white active:scale-95 transition-colors shrink-0"
                        >
                            <Pencil className="w-3 h-3" />
                            <span>Editar</span>
                        </button>
                    )}
                </div>

                {/* Enlaces utilitarios discretos */}
                {fullAddress && (
                    <div className="flex items-center gap-4 pl-6 pt-0.5 text-xs">
                        <button
                            type="button"
                            onClick={handleCopyAddress}
                            className="inline-flex items-center gap-1.5 font-semibold text-neutral-300 hover:text-white transition-colors"
                        >
                            {copiedAddr ? (
                                <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    <span className="text-emerald-400">Copiado</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3.5 h-3.5 text-neutral-500" />
                                    <span>Copiar guía</span>
                                </>
                            )}
                        </button>
                        <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-neutral-400 hover:text-white transition-colors"
                        >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Google Maps</span>
                        </a>
                    </div>
                )}
            </div>
        </section>
    );
}
