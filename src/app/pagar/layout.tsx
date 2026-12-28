import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
    title: { default: 'Pagar pedido', template: `%s | ${SITE_CONFIG.name}` },
    description: 'Completá el pago o aboná al saldo de tu pedido.',
    robots: { index: false, follow: false },
};

export default function PagarLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
