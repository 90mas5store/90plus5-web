import { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/buildMetadata";
import { EXCHANGE_POLICY, formatLegalDate } from "@/lib/config/site";
import { formatFreeZones, formatLeadTime } from "@/lib/config/orderPolicy";
import { getOrderPolicy } from "@/lib/orderPolicySettings";

export const metadata: Metadata = buildMetadata({
  title: "Envíos y devoluciones",
  description: "Información de envíos a todo Honduras: costos, tiempos de entrega y política de devoluciones de 90+5 Store.",
  path: "/legal/envios",
});

export default async function EnviosPage() {
    const policy = await getOrderPolicy();
    const freeZones = formatFreeZones(policy);

    return (
        <article>
            <h1>Envíos y Devoluciones</h1>
            <p className="!text-neutral-500 !text-xs !mb-0">Última actualización: {formatLegalDate()}</p>

            <h2>1. Cobertura de Envíos</h2>
            <p>
                Realizamos envíos a <strong>todo el territorio nacional de Honduras</strong> (los 18 departamentos). Trabajamos con servicios confiables de mensajería nacional para garantizar que tu pedido llegue a tiempo, con seguimiento y en perfectas condiciones.
            </p>

            <h2>2. Modalidad Bajo Pedido y Tiempos de Entrega</h2>
            <p>
                En <strong>90+5 Store</strong> no disponemos de tienda física ni manejamos stock para venta inmediata. Operamos de manera 100% digital y principalmente <strong>bajo pedido (por encargo)</strong>. Este modelo nos permite ofrecerte cualquier camiseta del mundo, versión jugador o aficionado, talla exacta y personalización sin las limitaciones de inventario físico de las tiendas convencionales.
            </p>
            <ul>
                <li>
                    <strong>Tiempo de Importación / Llegada:</strong> Los pedidos bajo encargo tardan de <strong>{formatLeadTime(policy)}</strong> en llegar a Honduras una vez confirmado el anticipo del {policy.depositPercent}%.
                </li>
                {freeZones && <li>
                    <strong>{freeZones}:</strong> Una vez recibido el pedido en el país, la entrega es <strong>Gratis</strong> vía entregas locales coordinadas en puntos convenidos o a domicilio.
                </li>}
                <li>
                    <strong>Resto del país (Nacional):</strong> Envíos a San Pedro Sula, La Ceiba, Choluteca, Comayagua y los 18 departamentos mediante envío nacional con tarifa plana de <strong>L. {policy.shippingCost}</strong>. El tiempo de tránsito nacional es de 1 a 3 días hábiles una vez despachado.
                </li>
            </ul>

            <h2>3. Rastreo de Pedido</h2>
            <p>
                Una vez que tu pedido llega a Honduras y es despachado, recibirás la confirmación y número de guía de tu envío. Puedes rastrear el estado de tu paquete en cualquier momento directamente en nuestra sección de <a href="/rastreo" className="text-[#E50914] no-underline hover:underline">Rastreo de Pedido</a>.
            </p>

            <h2>4. Política de Cambios</h2>
            <p>
                Queremos que estés feliz con tu fichaje.
            </p>
            <ul>
                <li>
                    <strong>Productos sin personalizar:</strong> Tienes {EXCHANGE_POLICY.sizeChangeDays} días calendario después de recibir el producto para solicitar un cambio de talla. La prenda debe estar nueva, sin uso, con etiquetas y en su empaque original. El cliente cubre los gastos de envío de retorno y reenvío.
                </li>
                <li>
                    <strong>Productos personalizados:</strong> Las camisetas con nombre o número personalizado (ya sea de jugador o propio) <strong>NO tienen cambio ni devolución</strong>, salvo defecto de fábrica comprobado, ya que son productos creados exclusivamente para ti.
                </li>
            </ul>

            <h2>5. Productos Defectuosos y Reembolsos</h2>
            <p>
                Si recibes un producto con defecto de fábrica (roturas, manchas, estampado dañado), contáctanos inmediatamente (máximo {EXCHANGE_POLICY.defectReportHours} horas tras recibirlo) con fotos del problema. Si procede la garantía, cubriremos los costos de reposición y envío. En caso de no contar con reposición disponible, tramitaremos el reembolso al mismo método de pago utilizado.
            </p>
        </article>
    );
}
