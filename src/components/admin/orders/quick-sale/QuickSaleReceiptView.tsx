'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Copy, Check, MessageCircle, Plus, ExternalLink, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { getWhatsappLink } from '@/lib/whatsapp';
import type { QuickSaleSuccessResult } from './types';

interface QuickSaleReceiptViewProps {
    result: QuickSaleSuccessResult;
    onRegisterAnother: () => void;
    onClose: () => void;
}

export default function QuickSaleReceiptView({
    result,
    onRegisterAnother,
    onClose,
}: QuickSaleReceiptViewProps) {
    const [copied, setCopied] = useState(false);

    const whatsappUrl = result.customerPhone
        ? getWhatsappLink({ phone: result.customerPhone, message: result.receiptText })
        : `https://wa.me/?text=${encodeURIComponent(result.receiptText)}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(result.receiptText);
            setCopied(true);
            toast.success('Recibo copiado');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('No se pudo copiar el recibo');
        }
    };

    return (
        <div className="px-5 py-5 space-y-5 overflow-y-auto">
            <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                        Venta #{result.orderRef} registrada
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5">
                        Ya aparece en Pedidos y Contabilidad.
                    </p>
                    {result.emailSent && result.customerEmail && (
                        <p className="text-[11px] text-emerald-400 flex items-center gap-1.5 mt-1.5 font-semibold">
                            <Mail className="w-3.5 h-3.5 shrink-0" />
                            Correo enviado a {result.customerEmail}
                        </p>
                    )}
                </div>
            </div>

            {/* Vista previa limpia del recibo */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Recibo para WhatsApp
                    </span>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-300 hover:text-white transition-colors"
                    >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Copiado' : 'Copiar texto'}
                    </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-neutral-200 bg-black/50 border border-white/[0.08] rounded-2xl p-3.5 leading-relaxed">
                    {result.receiptText}
                </pre>
            </div>

            {/* Jerarquía estricta: 1 CTA principal (WhatsApp) + secundarias calmas */}
            <div className="space-y-2.5 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-white hover:bg-neutral-200 active:scale-[0.98] text-black font-extrabold rounded-xl px-4 py-3 text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2"
                >
                    <MessageCircle className="w-4 h-4" />
                    {result.customerPhone ? `Enviar recibo a ${result.customerName}` : 'Compartir recibo en WhatsApp'}
                </a>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={onRegisterAnother}
                        className="bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] text-white rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        Otra venta
                    </button>
                    <Link
                        href={`/admin/orders/${result.orderId}`}
                        onClick={onClose}
                        className="bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] text-neutral-200 hover:text-white rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                        Ver pedido
                        <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>
        </div>
    );
}
