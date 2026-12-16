import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
    title: { default: 'Pagar pedido', template: `%s | ${SITE_CONFIG.name}` },
    description: 'Completa el pago o abona al saldo de tu pedido con tarjeta o transferencia bancaria.',
    robots: { index: false, follow: false },
};

export default function PagarLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
