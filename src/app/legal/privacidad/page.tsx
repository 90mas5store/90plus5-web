import type { Metadata } from 'next';
import ConsentPreferencesButton from '@/components/legal/ConsentPreferencesButton';
import DataToolList from '@/components/legal/DataToolList';
import LegalContact from '@/components/legal/LegalContact';
import LegalDocument from '@/components/legal/LegalDocument';
import { getPublicPaymentInfo } from '@/lib/config/banks.server';
import { getEssentialTools, getMeasurementTools } from '@/lib/config/dataTools';
import { SAVED_CART_DAYS } from '@/lib/config/customerAlerts';
import { INFO_ROUTES } from '@/lib/config/routes';
import { CONTACT, SITE_CONFIG } from '@/lib/config/site';
import { getStoreIdentity } from '@/lib/helpSettings';
import { ORDERS_SESSION_DAYS } from '@/lib/orders/customerAccess';
import { buildMetadata } from '@/lib/seo/buildMetadata';
import { buttonClass } from '@/lib/ui/button';

export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
    title: 'Política de privacidad',
    description: `Qué datos pide ${SITE_CONFIG.name}, para qué los usa, con quién los comparte y cómo cambiar tu permiso de medición.`,
    path: INFO_ROUTES.privacy,
});

export default async function PrivacidadPage() {
    const [{ cardEnabled }, identity] = await Promise.all([getPublicPaymentInfo(), getStoreIdentity()]);

    return (
        <LegalDocument
            title="Política de privacidad"
            summary={[
                <>Pedimos solo lo necesario para preparar y entregar tu pedido.</>,
                <><strong>No vendemos tus datos.</strong></>,
                <>Contamos cuántas visitas llegan, sin saber de quién son. Para medir algo más te pedimos permiso, y podés retirarlo cuando quieras.</>,
            ]}
            sections={[
                {
                    id: 'datos',
                    title: 'Datos que pedimos',
                    content: (
                        <ul>
                            <li>Nombre, teléfono y correo, para avisarte y coordinar la entrega.</li>
                            <li>Departamento, municipio y dirección de entrega.</li>
                            <li>Lo que pedís y tus comprobantes de pago.</li>
                            {cardEnabled && <li>Si pagás con tarjeta, los datos viajan cifrados a la pasarela. No guardamos el número ni el código de seguridad.</li>}
                        </ul>
                    ),
                },
                {
                    id: 'uso',
                    title: 'Para qué los usamos',
                    content: (
                        <ul>
                            <li>Procesar tu pedido, cobrarlo y entregarlo.</li>
                            <li>Avisarte por correo o WhatsApp en qué va.</li>
                            <li>Prevenir fraudes y resolver reclamos.</li>
                            <li>Enviarte novedades de la tienda por correo. Podés darte de baja desde el enlace que trae cada uno.</li>
                            <li>
                                Recordarte tu carrito o avisarte de cierres y modelos nuevos, solo si lo pedís. El carrito guardado se borra a los{' '}
                                {SAVED_CART_DAYS} días.
                            </li>
                            <li>Mostrarte tus pedidos anteriores cuando entrás con el enlace que enviamos a tu correo.</li>
                        </ul>
                    ),
                },
                {
                    id: 'terceros',
                    title: 'Con quién los compartimos',
                    content: (
                        <>
                            <p>Solo con los servicios que hacen funcionar la tienda:</p>
                            <DataToolList tools={getEssentialTools(cardEnabled)} />
                        </>
                    ),
                },
                {
                    id: 'medicion',
                    title: 'Medición con tu permiso',
                    content: (
                        <>
                            <p>Si tocás «Aceptar» en el aviso, usamos estas herramientas para saber qué mejorar. Con «Solo necesarias» no se activan.</p>
                            <DataToolList tools={getMeasurementTools()} />
                            <ConsentPreferencesButton className={buttonClass('secondary', 'md', 'w-full sm:w-auto')} />
                            <p className="mt-4">
                                Aparte, y aunque elijas «Solo necesarias», sumamos cuántas visitas llegan por día y desde qué canal (por ejemplo, Google o
                                Instagram), y cuántas veces se comparte un producto. Son totales: no usan cookies ni guardan quién sos, qué viste, tu conexión ni tu
                                ubicación.
                            </p>
                        </>
                    ),
                },
                {
                    id: 'dispositivo',
                    title: 'Qué se guarda en tu dispositivo',
                    content: (
                        <ul>
                            <li><strong>Carrito:</strong> se vacía a los 7 días sin cambios.</li>
                            <li><strong>Búsquedas recientes y tu decisión sobre la medición:</strong> hasta que las borrés del navegador.</li>
                            <li><strong>Resumen de tu última compra:</strong> hasta que cerrés la pestaña.</li>
                            <li><strong>Acceso a Mis pedidos:</strong> una cookie que vence a los {ORDERS_SESSION_DAYS} días o al salir.</li>
                            <li><strong>Cookies de medición:</strong> solo si aceptaste. Al retirar el permiso borramos las de esta tienda.</li>
                        </ul>
                    ),
                },
                {
                    id: 'derechos',
                    title: 'Tus derechos',
                    content: (
                        <p>
                            Podés pedir ver, corregir o eliminar tus datos escribiendo a{' '}
                            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
                        </p>
                    ),
                },
                { id: 'contacto', title: 'Quién responde', content: <LegalContact identity={identity} /> },
            ]}
        />
    );
}
