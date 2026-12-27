import { CONTACT, SITE_CONFIG } from './site';
import { balancePercent, formatFreeZones, formatLeadTime, type OrderPolicy } from './orderPolicy';
import { formatBankList, type PublicPaymentInfo } from './paymentCopy';

export interface FaqItem {
    question: string;
    answer: string;
}

function buildPaymentAnswer({ cardEnabled, banks }: PublicPaymentInfo, policy: OrderPolicy): string {
    const deposit = `Pagas el ${policy.depositPercent}% de anticipo para encargar y el ${balancePercent(policy)}% restante antes de la entrega o al recibir, en Lempiras (HNL).`;
    const transfer = banks.length > 0
        ? `Puedes transferir a nuestras cuentas de ${formatBankList(banks)}, o desde cualquier otro banco de ${SITE_CONFIG.country} por ACH.`
        : `Puedes pagar por transferencia desde cualquier banco de ${SITE_CONFIG.country}.`;
    const card = cardEnabled ? ' También aceptamos tarjeta Visa y Mastercard en línea, con 3D Secure.' : '';
    return `${deposit} ${transfer}${card}`;
}

/** Preguntas frecuentes de la tienda. Los pagos y las reglas salen del admin. */
export function buildStoreFaqs(payment: PublicPaymentInfo, policy: OrderPolicy): FaqItem[] {
    const freeZones = formatFreeZones(policy);
    return [
        {
            question: "¿Cómo funciona la compra bajo pedido y cuánto tarda en llegar?",
            answer: `En 90+5 Store trabajamos principalmente bajo pedido (por encargo). Nos dices equipo, versión, talla y personalización, y buscamos esa camiseta, sea actual o retro. El pedido tarda de ${formatLeadTime(policy)} en llegar a Honduras. Una vez que el pedido arriba al país, coordinamos tu entrega local en Tegucigalpa o lo despachamos a nivel nacional a cualquier departamento.`,
        },
        {
            question: "¿Tienen tienda física o manejan stock para venta inmediata?",
            answer: "No contamos con tienda física ni manejamos stock para venta o entrega inmediata. Operamos como una tienda deportiva 100% digital bajo pedido con sede en Tegucigalpa. Por eso puedes pedir modelos y tallas que normalmente no están en una tienda, y resolver tus dudas por WhatsApp antes de pagar.",
        },
        {
            question: "¿Hacen envíos a todo Honduras?",
            answer: `Sí, realizamos envíos a nivel nacional a los 18 departamentos de Honduras mediante servicios confiables de mensajería nacional. ${freeZones ? `En ${freeZones} coordinamos entregas locales con envío gratis. Al resto del país enviamos` : 'Enviamos a todo el país'} con tarifa plana fija de L. ${policy.shippingCost} y seguimiento en línea.`,
        },
        {
            question: "¿Cómo se realiza el pago de un pedido por encargo?",
            answer: buildPaymentAnswer(payment, policy),
        },
        {
            question: `¿Cómo puedo abonar o pagar el ${balancePercent(policy)}% restante de mi pedido?`,
            answer: `Puedes abonar o liquidar tu saldo en cualquier momento, incluso mientras tu pedido viene en tránsito. Entra a Rastreo de Pedido con tu código: ahí ves tu estado de cuenta y ${payment.cardEnabled ? 'pagas con tarjeta o ' : ''}subes tu comprobante de transferencia.`,
        },
        {
            question: "¿Cómo me acompañan durante el pedido?",
            answer: `Te atendemos por WhatsApp (${CONTACT.phoneDisplay}) en cada paso: te asesoramos con la tabla de medidas para elegir tu talla exacta entre versión jugador y aficionado, te confirmamos el encargo, te notificamos cuando tu pedido llega al país y te brindamos garantía por cualquier defecto de fábrica comprobado.`,
        },
        {
            question: "¿Dónde comprar camisas de fútbol en Tegucigalpa y el resto de Honduras?",
            answer: "En 90+5 Store puedes pedir camisas de clubes y selecciones desde la web o por WhatsApp. Somos una tienda en línea con sede en Tegucigalpa: ahí coordinamos la entrega contigo, y al resto de Honduras enviamos por mensajería.",
        },
        {
            question: "¿Dónde comprar camisetas versión jugador en Honduras?",
            answer: "En 90+5 Store puedes encargar camisetas versión jugador con tela ligera, corte ajustado y detalles termosellados. Disponibles bajo pedido con entrega en Tegucigalpa y envíos a todo Honduras.",
        },
        {
            question: "¿Qué camisas de equipos hondureños tienen?",
            answer: "De la liga hondureña tenemos camisas de Olimpia y Motagua, además de la Selección Nacional de Honduras. Todas se piden por encargo.",
        },
        {
            question: "¿Tienen camisetas de Real Madrid, Barcelona y otros clubes internacionales?",
            answer: "Sí. Puedes encargar camisetas de los clubes más importantes del mundo: Real Madrid, FC Barcelona, Manchester City, Liverpool, Arsenal, PSG, Bayern Munich, Juventus, Inter de Milán y más, en versión aficionado y jugador.",
        },
        {
            question: "¿Tienen camisetas de selecciones para el Mundial?",
            answer: "Sí. Contamos con equipaciones de selecciones nacionales para el Mundial, disponibles bajo pedido en versión aficionado y versión jugador con personalización de dorsales.",
        },
        {
            question: "¿Cuál es la diferencia entre camiseta versión jugador y versión aficionado?",
            answer: "La versión jugador tiene tela más delgada y ligera, corte ajustado y escudos termosellados. La versión aficionado utiliza una tela más gruesa y resistente con escudos bordados, ideal para uso diario y casual.",
        },
    ];
}

/** Datos estructurados FAQPage, con el mismo contenido que se ve en pantalla. */
export function buildFaqJsonLd(faqs: FaqItem[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
    };
}
