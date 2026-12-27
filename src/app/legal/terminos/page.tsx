import { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/buildMetadata";
import { formatLegalDate } from "@/lib/config/site";
import { getPublicPaymentInfo } from "@/lib/config/banks.server";
import { formatBankList } from "@/lib/config/paymentCopy";
import { balancePercent, formatFreeZones, formatLeadTime } from "@/lib/config/orderPolicy";
import { getOrderPolicy } from "@/lib/orderPolicySettings";

// Las formas de pago salen del admin
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  title: "Términos y condiciones",
  description: "Términos y condiciones de compra en 90+5 Store Honduras: productos, personalización, envíos y garantías.",
  path: "/legal/terminos",
});

export default async function TerminosPage() {
    const [payment, policy] = await Promise.all([getPublicPaymentInfo(), getOrderPolicy()]);
    const freeZones = formatFreeZones(policy);

    return (
        <article>
            <h1>Términos y Condiciones</h1>
            <p className="!text-neutral-500 !text-xs !mb-0">Última actualización: {formatLegalDate()}</p>

            <h2>1. Introducción</h2>
            <p>
                Bienvenido a <strong>90+5 Store</strong>. Al acceder y realizar compras en nuestro sitio web, aceptas los siguientes términos y condiciones. Te recomendamos leerlos detenidamente antes de realizar cualquier pedido.
            </p>

            <h2>2. Productos y Personalización</h2>
            <p>
                Ofrecemos camisetas deportivas importadas de alta calidad en versión aficionado y versión jugador. Nos esforzamos por mostrar los colores y detalles con la mayor precisión posible. Sin embargo:
            </p>
            <ul>
                <li>Los colores pueden variar ligeramente según la pantalla de tu dispositivo.</li>
                <li>La personalización (nombre y número) se realiza exactamente como la escribe el cliente. No nos hacemos responsables por errores ortográficos introducidos por el usuario.</li>
            </ul>

            <h2>3. Pedidos, Moneda y Métodos de Pago</h2>
            <p>
                Todos los precios publicados y los cobros procesados en nuestra tienda se expresan y liquidan en <strong>Lempiras hondureños (HNL)</strong>. Ofrecemos múltiples formas de pago para tu comodidad y seguridad:
            </p>
            <ul>
                <li>
                    <strong>Transferencia Bancaria:</strong> Requerimos un anticipo del {policy.depositPercent}% para procesar pedidos bajo encargo. {payment.banks.length > 0 && <>Aceptamos transferencias directas a nuestras cuentas de {formatBankList(payment.banks)}, así como transferencias ACH desde cualquier banco de Honduras.</>}
                </li>
                <li>
                    <strong>Saldo Restante:</strong> El {balancePercent(policy)}% restante se paga antes del despacho o, si coordinamos una entrega local y elegiste efectivo, al recibir. Puedes hacer abonos en cualquier momento desde tu enlace de <a href="/rastreo">Rastreo de Pedido</a>.
                </li>
                {payment.cardEnabled && (
                    <>
                        <li>
                            <strong>Tarjetas de Crédito y Débito (Visa y Mastercard):</strong> Puedes pagar en línea el <strong>{policy.depositPercent}% de anticipo</strong> o el <strong>100% del total</strong>. Todas las transacciones se procesan con autenticación <strong>3D Secure</strong>.
                        </li>
                        <li>
                            <strong>Seguridad en Pagos Electrónicos:</strong> Los datos de tarjeta se transmiten cifrados vía TLS exclusivamente para su tokenización inmediata ante nuestra pasarela certificada PCI-DSS. 90+5 Store nunca almacena números de tarjeta ni códigos CVV.
                        </li>
                    </>
                )}
                <li>
                    <strong>Plazo de Confirmación:</strong> Los pedidos con método de transferencia bancaria que no reciban su comprobante en un plazo de 48 horas podrán ser cancelados para no demorar la orden de importación.
                </li>
            </ul>

            <h2>4. Tiempos de Entrega</h2>
            <p>
                Operamos de manera 100% digital sin local físico ni inventario para venta inmediata. Todas las prendas se procesan principalmente bajo la modalidad de encargo. Los tiempos de entrega se componen de:
            </p>
            <ul>
                <li><strong>Bajo Pedido (Importación):</strong> {formatLeadTime(policy)} aproximadamente desde la confirmación del anticipo del {policy.depositPercent}%.</li>
                {freeZones && <li><strong>Entregas en {freeZones}:</strong> Coordinación local gratuita una vez recibido el producto en el país.</li>}
                <li><strong>Envíos Nacionales:</strong> 1 a 3 días hábiles una vez despachado por mensajería nacional a cualquier departamento de Honduras.</li>
            </ul>

            <h2>5. Cambios, Cancelaciones y Reembolsos</h2>
            <p>
                Debido a la naturaleza bajo pedido y personalizada de nuestros productos:
            </p>
            <ul>
                <li><strong>Productos personalizados:</strong> No aceptamos cambios ni devoluciones en camisetas personalizadas con nombre o número, salvo que presenten un defecto de fábrica evidente.</li>
                <li><strong>Productos sin personalizar:</strong> Se aceptan cambios de talla dentro de los primeros 3 días calendario de recibido, siempre que la prenda esté intacta y con etiquetas. El cliente asume los costos de envío de retorno y reenvío.</li>
                <li><strong>Cancelaciones:</strong> Una vez confirmado el anticipo y enviada la orden a fabricación/importación, el pedido no es cancelable salvo causa imputable a 90+5 Store (como falta de disponibilidad del producto).</li>
                {payment.cardEnabled && <li><strong>Reembolsos a tarjeta:</strong> Cuando proceda un reembolso autorizado (por cancelación previa al encargo o defecto de fábrica comprobado sin reposición disponible), la reversión se tramita al mismo método de pago utilizado. El tiempo de acreditación depende del banco emisor y suele tomar entre <strong>5 y 15 días hábiles</strong>.</li>}
            </ul>

            <h2>6. Propiedad Intelectual</h2>
            <p>
                Todo el contenido de este sitio (imágenes, logotipos, textos) es propiedad de 90+5 Store o de sus respectivos dueños, utilizado aquí con fines ilustrativos y comerciales legítimos.
            </p>

            <h2>7. Contacto</h2>
            <p>
                Si tienes dudas sobre estos términos, contáctanos en <a href="mailto:contacto@90mas5.store">contacto@90mas5.store</a> o vía WhatsApp.
            </p>
        </article>
    );
}
