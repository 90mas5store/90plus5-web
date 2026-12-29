import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import CopyButton from '@/components/admin/CopyButton';
import { PRIMARY } from '@/components/admin/surfaces';
import Sheet from '@/components/admin/ui/Sheet';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { whatsAppShareUrl } from '@/lib/config/externalLinks';
import { orderPath } from '@/lib/config/routes';
import { getWhatsappLink } from '@/lib/whatsapp';
import type { QuickSaleSuccessResult } from './types';

interface QuickSaleReceiptViewProps {
    result: QuickSaleSuccessResult;
    onRegisterAnother: () => void;
    onClose: () => void;
}

export default function QuickSaleReceiptView({ result, onRegisterAnother, onClose }: QuickSaleReceiptViewProps) {
    const { customerPhone, customerName, receiptText, orderRef, orderId } = result;
    return (
        <Sheet
            wide
            title={`Venta #${orderRef} registrada`}
            onClose={onClose}
            footer={
                <div className="space-y-2">
                    <a
                        href={customerPhone ? getWhatsappLink({ phone: customerPhone, message: receiptText }) : whatsAppShareUrl(receiptText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${PRIMARY} flex min-h-11 w-full`}
                    >
                        <MessageCircle aria-hidden className="h-4 w-4" />
                        {customerPhone ? `Mandar el recibo a ${customerName}` : 'Mandar el recibo por WhatsApp'}
                    </a>
                    <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={onRegisterAnother} className={ADD_BUTTON}>
                            Otra venta
                        </button>
                        <Link href={orderPath(orderId)} onClick={onClose} className={ADD_BUTTON}>
                            Ver pedido
                        </Link>
                    </div>
                </div>
            }
        >
            <div className="overflow-y-auto px-5">
                <p className="whitespace-pre-wrap break-words border-y border-white/[0.06] py-3 text-sm leading-relaxed text-neutral-200">{receiptText}</p>
                <CopyButton text={receiptText} label="Copiar recibo" />
            </div>
        </Sheet>
    );
}
