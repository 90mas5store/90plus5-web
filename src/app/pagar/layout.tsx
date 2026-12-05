import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Pagar Pedido | 90+5 Store',
    description: 'Completa el pago o abona al saldo de tu pedido con tarjeta o transferencia bancaria.',
    robots: { index: false, follow: false },
};

export default function PagarLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
