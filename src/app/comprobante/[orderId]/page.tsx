import { redirect } from 'next/navigation';

export default function ComprobanteRedirectPage({
    params,
}: {
    params: { orderId: string };
}) {
    redirect(`/pagar/${encodeURIComponent(params.orderId)}`);
}
