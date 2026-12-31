import { redirect } from 'next/navigation';

export default async function ComprobanteRedirectPage({
    params,
}: {
    params: Promise<{ orderId: string }>;
}) {
    const { orderId } = await params;
    redirect(`/pagar/${encodeURIComponent(orderId)}`);
}
