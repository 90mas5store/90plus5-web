import type { Metadata } from 'next';
import Link from 'next/link';
import WhatsAppLink from '@/components/help/WhatsAppLink';
import LegalContact from '@/components/legal/LegalContact';
import LegalDocument from '@/components/legal/LegalDocument';
import { formatFreeZones, formatLeadTime } from '@/lib/config/orderPolicy';
import { INFO_ROUTES } from '@/lib/config/routes';
import { EXCHANGE_POLICY, SERVICE_TIMES, SITE_CONFIG } from '@/lib/config/site';
import { getStoreIdentity } from '@/lib/helpSettings';
import { getOrderPolicy } from '@/lib/orderPolicySettings';
import { buildMetadata } from '@/lib/seo/buildMetadata';

// Plazos y tarifas salen del admin
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
    title: 'Envíos, cambios y devoluciones',
    description: `Costos y tiempos de envío a todo ${SITE_CONFIG.country}, y los pasos para pedir un cambio de talla o reportar un defecto en ${SITE_CONFIG.name}.`,
    path: INFO_ROUTES.shipping,
});

export default async function EnviosPage() {
    const [policy, identity] = await Promise.all([getOrderPolicy(), getStoreIdentity()]);
    const freeZones = formatFreeZones(policy);
    const { sizeChangeDays, defectReportHours } = EXCHANGE_POLICY;

    return (
        <LegalDocument
            title="Envíos, cambios y devoluciones"
            summary={[
                <>Tu pedido llega a {SITE_CONFIG.country} en <strong>{formatLeadTime(policy)}</strong> desde que confirmamos el anticipo.</>,
                <>El envío nacional cuesta <strong>L {policy.shippingCost}</strong>{freeZones && <>; en {freeZones} la entrega es gratis</>}.</>,
                <>Tenés <strong>{sizeChangeDays} días</strong> para cambiar la talla si la prenda no lleva nombre ni número.</>,
                <>Un defecto de fábrica se reporta dentro de las <strong>{defectReportHours} horas</strong> y lo cubrimos nosotros.</>,
            ]}
            sections={[
                {
                    id: 'tiempos',
                    title: 'Tiempos de entrega',
                    content: (
                        <>
                            <p>
                                Trabajamos por encargo: no tenemos tienda física ni prendas para entrega inmediata. El tiempo
                                total es la llegada al país más la entrega.
                            </p>
                            <ul>
                                <li><strong>Llegada a {SITE_CONFIG.country}:</strong> {formatLeadTime(policy)} desde que confirmamos el anticipo del {policy.depositPercent}%. Es un estimado.</li>
                                <li><strong>Envío nacional:</strong> {SERVICE_TIMES.nationalTransit} una vez despachado.</li>
                            </ul>
                        </>
                    ),
                },
                {
                    id: 'costos',
                    title: 'Cobertura y costo',
                    content: (
                        <ul>
                            {freeZones && <li><strong>{freeZones}:</strong> entrega gratis, en un punto convenido o a domicilio.</li>}
                            <li><strong>{freeZones ? 'Resto del país' : 'Todo el país'}:</strong> tarifa única de L {policy.shippingCost} por mensajería, a los 18 departamentos.</li>
                        </ul>
                    ),
                },
                {
                    id: 'rastreo',
                    title: 'Seguimiento',
                    content: (
                        <p>
                            Podés ver la etapa de tu pedido y tu saldo en <Link href={INFO_ROUTES.tracking}>Rastreo</Link> con tu
                            código. Al despacharlo te damos el número de guía.
                        </p>
                    ),
                },
                {
                    id: 'cambios',
                    title: 'Cómo cambiar la talla',
                    content: (
                        <>
                            <p>
                                Aplica a prendas sin nombre ni número, nuevas, sin uso, con etiquetas y con su empaque. Los envíos
                                de ida y vuelta corren por tu cuenta.
                            </p>
                            <ol>
                                <li>Escribinos dentro de los {sizeChangeDays} días calendario después de recibirla, con tu código de pedido y la talla que necesitás.</li>
                                <li>Te confirmamos si procede, adónde enviarla y cuándo llegaría la nueva.</li>
                                <li>Nos la enviás y revisamos que esté en buen estado.</li>
                                <li>Te enviamos la nueva talla.</li>
                            </ol>
                            <WhatsAppLink message="¡Hola! Quiero cambiar la talla de mi pedido. Mi código es: ">Pedir un cambio</WhatsAppLink>
                            <p className="mt-4">
                                Las prendas <strong>con nombre o número no se cambian ni se devuelven</strong>, porque se hacen solo
                                para vos. La excepción es un defecto de fábrica.
                            </p>
                        </>
                    ),
                },
                {
                    id: 'defectos',
                    title: 'Cómo reportar un defecto',
                    content: (
                        <>
                            <p>Son defectos de fábrica las roturas, manchas o estampados dañados con los que llega la prenda.</p>
                            <ol>
                                <li>Escribinos dentro de las {defectReportHours} horas después de recibirla, con tu código de pedido y fotos del problema.</li>
                                <li>Revisamos las fotos y te decimos si procede la garantía.</li>
                                <li>Si procede, cubrimos la reposición y su envío.</li>
                                <li>Si no hay reposición disponible, te devolvemos el dinero por el mismo medio con que pagaste.</li>
                            </ol>
                            <WhatsAppLink message="¡Hola! Mi pedido llegó con un defecto. Mi código es: ">Reportar un defecto</WhatsAppLink>
                        </>
                    ),
                },
                { id: 'contacto', title: 'Quién responde', content: <LegalContact identity={identity} /> },
            ]}
        />
    );
}
