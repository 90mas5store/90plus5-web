import type { Metadata } from 'next';
import Link from 'next/link';
import LegalContact from '@/components/legal/LegalContact';
import LegalDocument from '@/components/legal/LegalDocument';
import { getPublicPaymentInfo } from '@/lib/config/banks.server';
import { balancePercent, formatFreeZones, formatLeadTime } from '@/lib/config/orderPolicy';
import { formatBankList } from '@/lib/config/paymentCopy';
import { INFO_ROUTES } from '@/lib/config/routes';
import { EXCHANGE_POLICY, SERVICE_TIMES, SITE_CONFIG } from '@/lib/config/site';
import { getStoreIdentity } from '@/lib/helpSettings';
import { getOrderPolicy } from '@/lib/orderPolicySettings';
import { buildMetadata } from '@/lib/seo/buildMetadata';

// Las formas de pago y las reglas salen del admin
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
    title: 'Términos y condiciones',
    description: `Condiciones de compra en ${SITE_CONFIG.name}: encargo, anticipo, pagos, cancelaciones y cambios.`,
    path: INFO_ROUTES.terms,
});

export default async function TerminosPage() {
    const [payment, policy, identity] = await Promise.all([getPublicPaymentInfo(), getOrderPolicy(), getStoreIdentity()]);
    const freeZones = formatFreeZones(policy);

    return (
        <LegalDocument
            title="Términos y condiciones"
            summary={[
                <>Vendemos por encargo: pagás el <strong>{policy.depositPercent}%</strong> para pedir y el <strong>{balancePercent(policy)}%</strong> antes de la entrega o al recibir.</>,
                <>Una vez enviado el encargo, <strong>el pedido no se cancela</strong>, salvo que la falla sea nuestra.</>,
                <>Las prendas con nombre o número no tienen cambio, salvo defecto de fábrica.</>,
            ]}
            sections={[
                {
                    id: 'aceptacion',
                    title: 'Aceptación',
                    content: <p>Al comprar en {SITE_CONFIG.name} aceptás estas condiciones. Leelas antes de hacer tu pedido.</p>,
                },
                {
                    id: 'productos',
                    title: 'Productos y personalización',
                    content: (
                        <ul>
                            <li>Vendemos camisas y ropa deportiva importada, en versión jugador y aficionado.</li>
                            <li>Los colores pueden variar un poco según tu pantalla.</li>
                            <li>El nombre y el número se estampan tal como los escribís. Revisalos antes de confirmar: no cubrimos errores de escritura.</li>
                        </ul>
                    ),
                },
                {
                    id: 'pagos',
                    title: 'Precios y pagos',
                    content: (
                        <>
                            <p>Los precios y cobros son en <strong>lempiras (HNL)</strong>.</p>
                            <ul>
                                <li><strong>Anticipo:</strong> {policy.depositPercent}% del valor de los productos, sin el envío, para procesar el encargo.</li>
                                <li><strong>Saldo:</strong> el {balancePercent(policy)}% restante y el envío se pagan antes del despacho o, si coordinamos una entrega local y elegiste efectivo, al recibir. Podés abonar en cualquier momento desde <Link href={INFO_ROUTES.tracking}>Rastreo</Link>.</li>
                                {payment.banks.length > 0 && <li><strong>Transferencia:</strong> a nuestras cuentas de {formatBankList(payment.banks)}, o por ACH desde otro banco de {SITE_CONFIG.country}.</li>}
                                {payment.cardEnabled && <li><strong>Tarjeta:</strong> Visa y Mastercard, por el anticipo o el total, con autenticación 3D Secure. No guardamos el número ni el código de seguridad.</li>}
                                <li><strong>Comprobante:</strong> si pagás por transferencia y no lo recibimos en {SERVICE_TIMES.proofDeadline}, podemos cancelar el pedido.</li>
                            </ul>
                        </>
                    ),
                },
                {
                    id: 'entrega',
                    title: 'Entrega',
                    content: (
                        <p>
                            El pedido llega al país en {formatLeadTime(policy)} aproximadamente desde que confirmamos el anticipo.
                            {freeZones && <> En {freeZones} la entrega es gratis.</>} El envío nacional tarda {SERVICE_TIMES.nationalTransit}{' '}
                            una vez despachado. El detalle está en <Link href={INFO_ROUTES.shipping}>Envíos, cambios y devoluciones</Link>.
                        </p>
                    ),
                },
                {
                    id: 'cancelaciones',
                    title: 'Cancelaciones, cambios y reembolsos',
                    content: (
                        <ul>
                            <li><strong>Cancelación:</strong> podés cancelar antes de que enviemos el encargo. Después ya no, salvo causa nuestra, como falta de disponibilidad.</li>
                            <li><strong>Cambio de talla:</strong> {EXCHANGE_POLICY.sizeChangeDays} días calendario desde que la recibís, si no lleva nombre ni número. <Link href={INFO_ROUTES.exchanges}>Ver los pasos</Link>.</li>
                            <li><strong>Defecto de fábrica:</strong> lo reportás dentro de {EXCHANGE_POLICY.defectReportHours} horas. <Link href={INFO_ROUTES.defects}>Ver los pasos</Link>.</li>
                            <li><strong>Reembolso:</strong> cuando procede, se hace por el mismo medio con que pagaste.{payment.cardEnabled && <> En tarjeta suele acreditarse entre 5 y 15 días hábiles, según el banco.</>}</li>
                        </ul>
                    ),
                },
                {
                    id: 'marcas',
                    title: 'Marcas y contenido',
                    content: (
                        <p>
                            Los nombres, escudos y marcas de clubes, selecciones, jugadores y fabricantes pertenecen a sus dueños.{' '}
                            {SITE_CONFIG.name} es una tienda independiente, sin afiliación ni patrocinio de ellos. Los textos y el diseño
                            propios de este sitio son nuestros.
                        </p>
                    ),
                },
                { id: 'contacto', title: 'Quién responde', content: <LegalContact identity={identity} /> },
            ]}
        />
    );
}
