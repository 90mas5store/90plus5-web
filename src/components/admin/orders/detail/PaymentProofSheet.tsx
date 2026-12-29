import { ExternalLink } from 'lucide-react';
import Sheet from '@/components/admin/ui/Sheet';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { getPaymentProofViewUrl } from '@/lib/payments/paymentProof';

export default function PaymentProofSheet({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
    const url = getPaymentProofViewUrl(paymentId);
    return (
        <Sheet
            wide
            title="Comprobante"
            onClose={onClose}
            footer={
                <a href={url} target="_blank" rel="noopener noreferrer" className={`${ADD_BUTTON} w-full`}>
                    <ExternalLink aria-hidden className="h-4 w-4" />
                    Abrir en grande
                </a>
            }
        >
            <div className="min-h-0 overflow-y-auto px-5">
                {/* eslint-disable-next-line @next/next/no-img-element -- archivo privado que se sirve por una ruta del panel */}
                <img src={url} alt="Comprobante de pago" className="mx-auto h-auto max-w-full rounded-xl" />
            </div>
        </Sheet>
    );
}
