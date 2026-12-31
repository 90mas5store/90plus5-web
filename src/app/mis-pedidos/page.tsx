import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/help/InfoPage';
import OrderAccessForm from '@/components/orders/OrderAccessForm';
import OrderHistory from '@/components/orders/OrderHistory';
import SignOutOrders from '@/components/orders/SignOutOrders';
import { INFO_ROUTES } from '@/lib/config/routes';
import { ORDERS_LINK_MINUTES, getOrdersSessionEmail } from '@/lib/orders/customerAccess';
import { getCustomerOrders } from '@/lib/orders/customerOrders';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Mis pedidos',
    robots: { index: false, follow: false },
};

export default async function MisPedidosPage({ searchParams }: { searchParams: Promise<{ vencido?: string }> }) {
    const email = await getOrdersSessionEmail();
    const { vencido } = await searchParams;

    if (email) {
        const orders = await getCustomerOrders(email);
        return (
            <InfoPage title="Mis pedidos" intro={<>Pedidos hechos con <strong className="break-all text-white">{email}</strong>.</>}>
                {orders.length > 0 ? <OrderHistory orders={orders} /> : <p className="mt-6 text-sm text-neutral-300">No hay pedidos con este correo.</p>}
                <div className="mt-3"><SignOutOrders /></div>
            </InfoPage>
        );
    }

    return (
        <InfoPage title="Mis pedidos" intro="Escribí el correo con el que compraste y te enviamos un enlace para entrar. No necesitás contraseña.">
            {vencido && (
                <p role="alert" className="mt-5 text-sm font-semibold text-amber-300">Ese enlace ya venció. Pedí uno nuevo.</p>
            )}
            <div className="mt-6 max-w-xl"><OrderAccessForm linkMinutes={ORDERS_LINK_MINUTES} /></div>
            <p className="mt-8 text-sm leading-relaxed text-neutral-400">
                ¿Tenés el número del pedido?{' '}
                <Link href={INFO_ROUTES.tracking} className="font-semibold text-white underline decoration-white/40 underline-offset-4">Rastrealo sin entrar</Link>.
            </p>
        </InfoPage>
    );
}
