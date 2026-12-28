import { z } from 'zod';
import { CONTACT, EXCHANGE_POLICY, SERVICE_TIMES, SITE_CONFIG } from './site';
import { INFO_ROUTES } from './routes';
import { POLICY_VARIABLES, formatFreeZones, type OrderPolicy } from './orderPolicy';
import { formatBankList, type PublicPaymentInfo } from './paymentCopy';

/**
 * Centro de ayuda: la única fuente de preguntas frecuentes de la tienda.
 * Se edita en el admin (Escaparate → Ayuda y Contacto) y se guarda en store_settings → help_center.
 * Las respuestas usan variables para no reescribirlas cuando cambia una regla.
 */
export const HELP_CENTER_KEY = 'help_center';

export const HELP_LIMITS = { topics: 12, items: 20, title: 40, question: 140, answer: 900 } as const;

const helpItemSchema = z.object({
    question: z.string().trim().min(1, 'Hay una pregunta vacía').max(HELP_LIMITS.question, `Cada pregunta admite hasta ${HELP_LIMITS.question} caracteres`),
    answer: z.string().trim().min(1, 'Hay una respuesta vacía').max(HELP_LIMITS.answer, `Cada respuesta admite hasta ${HELP_LIMITS.answer} caracteres`),
});

const helpTopicSchema = z.object({
    id: z.string().regex(/^[a-z0-9-]{1,40}$/, 'Tema inválido'),
    title: z.string().trim().min(1, 'Hay un tema sin nombre').max(HELP_LIMITS.title, `El nombre del tema admite hasta ${HELP_LIMITS.title} caracteres`),
    items: z.array(helpItemSchema).max(HELP_LIMITS.items, `Cada tema admite hasta ${HELP_LIMITS.items} preguntas`),
});

export const helpCenterSchema = z.object({
    topics: z
        .array(helpTopicSchema)
        .min(1, 'Dejá al menos un tema')
        .max(HELP_LIMITS.topics, `Se admiten hasta ${HELP_LIMITS.topics} temas`)
        .refine((topics) => new Set(topics.map(({ id }) => id)).size === topics.length, 'Hay dos temas repetidos'),
});

export type HelpCenter = z.infer<typeof helpCenterSchema>;
export type HelpTopic = HelpCenter['topics'][number];
export type HelpItem = HelpTopic['items'][number];

/** Tema cuyas preguntas también se muestran en Rastreo. */
export const TRACKING_TOPIC_ID = 'seguimiento';

/** Página donde continúa cada tema. Si el admin borra el tema, su enlace desaparece con él. */
export const HELP_TOPIC_LINKS: Record<string, { label: string; href: string } | undefined> = {
    pagos: { label: 'Ver términos de compra', href: INFO_ROUTES.terms },
    envios: { label: 'Ver política de envíos', href: INFO_ROUTES.shipping },
    cambios: { label: 'Ver los pasos para un cambio', href: INFO_ROUTES.exchanges },
    [TRACKING_TOPIC_ID]: { label: 'Rastrear mi pedido', href: INFO_ROUTES.tracking },
};

export interface HelpContext {
    policy: OrderPolicy;
    payment: PublicPaymentInfo;
}

/** Variables disponibles en las respuestas, con lo que hacen. */
export const HELP_VARIABLES: Record<string, { hint: string; value: (context: HelpContext) => string }> = {
    anticipo: { hint: 'Porcentaje de anticipo', value: ({ policy }) => POLICY_VARIABLES.anticipo(policy) },
    saldo: { hint: 'Porcentaje restante', value: ({ policy }) => POLICY_VARIABLES.saldo(policy) },
    plazo: { hint: 'Semanas de llegada', value: ({ policy }) => POLICY_VARIABLES.plazo(policy) },
    dias_cierre: { hint: 'Días de cierre del mes', value: ({ policy }) => POLICY_VARIABLES.dias_cierre(policy) },
    formas_pago: {
        hint: 'Bancos y tarjeta activos',
        value: ({ payment: { banks, cardEnabled } }) =>
            (banks.length > 0
                ? `Transferís a nuestras cuentas de ${formatBankList(banks)}, o desde otro banco de ${SITE_CONFIG.country} por ACH.`
                : `Pagás por transferencia desde cualquier banco de ${SITE_CONFIG.country}.`) +
            (cardEnabled ? ' También aceptamos tarjeta Visa y Mastercard en línea.' : ''),
    },
    costo_envio: {
        hint: 'Tarifa y zonas gratis',
        value: ({ policy }) => {
            const free = formatFreeZones(policy);
            return free
                ? `En ${free} la entrega es gratis. Al resto del país cuesta L ${policy.shippingCost}.`
                : `El envío cuesta L ${policy.shippingCost} a cualquier parte del país.`;
        },
    },
    dias_cambio: { hint: 'Días para cambiar talla', value: () => `${EXCHANGE_POLICY.sizeChangeDays} días` },
    horas_defecto: { hint: 'Horas para reportar un defecto', value: () => `${EXCHANGE_POLICY.defectReportHours} horas` },
    revision_pago: { hint: 'Tiempo de revisión del comprobante', value: () => SERVICE_TIMES.proofReview },
    transito: { hint: 'Tránsito nacional', value: () => SERVICE_TIMES.nationalTransit },
    whatsapp: { hint: 'Número de WhatsApp', value: () => CONTACT.phoneDisplay },
};

export function fillHelpVariables(text: string, context: HelpContext): string {
    return text.replace(/\{([a-z_]+)\}/gi, (match, name: string) => {
        const variable = Object.hasOwn(HELP_VARIABLES, name.toLowerCase()) ? HELP_VARIABLES[name.toLowerCase()] : null;
        return variable ? variable.value(context) : match;
    });
}

/** Variables escritas que no existen: el cliente las vería tal cual. */
export function findUnknownVariables(center: HelpCenter): string[] {
    const written = center.topics
        .flatMap(({ items }) => items.flatMap(({ question, answer }) => [question, answer]))
        .flatMap((text) => Array.from(text.matchAll(/\{([^{}]*)\}/g), ([, name]) => name));
    return Array.from(new Set(written.filter((name) => !Object.hasOwn(HELP_VARIABLES, name.toLowerCase()))));
}

/** Temas con preguntas y con las variables ya reemplazadas, listos para mostrar. */
export function resolveHelpTopics(center: HelpCenter, context: HelpContext): HelpTopic[] {
    return center.topics
        .filter(({ items }) => items.length > 0)
        .map((topic) => ({
            ...topic,
            items: topic.items.map(({ question, answer }) => ({
                question: fillHelpVariables(question, context),
                answer: fillHelpVariables(answer, context),
            })),
        }));
}

export const flattenHelp = (topics: HelpTopic[]): HelpItem[] => topics.flatMap(({ items }) => items);

/** Punto de partida mientras el admin no haya guardado los suyos. */
export const INITIAL_HELP_CENTER: HelpCenter = {
    topics: [
        {
            id: 'pedidos',
            title: 'Cómo pedir',
            items: [
                {
                    question: '¿Cómo funciona la compra por encargo?',
                    answer: 'Elegís equipo, versión y talla, y si querés, nombre y número. Con el {anticipo} de anticipo la encargamos. Cerramos pedidos los días {dias_cierre} de cada mes y llega en {plazo}. Si no ves la camisa que buscás, actual o retro, escribinos y la cotizamos.',
                },
                {
                    question: '¿Tienen tienda física o camisas para entrega inmediata?',
                    answer: `No. Somos una tienda en línea con sede en ${SITE_CONFIG.location}, y todo se trae por encargo. Por eso podés pedir modelos y tallas que normalmente no están en una tienda.`,
                },
                {
                    question: '¿Dónde comprar camisas de fútbol en Tegucigalpa y el resto de Honduras?',
                    answer: 'En esta web o por WhatsApp al {whatsapp}. En Tegucigalpa coordinamos la entrega con vos, y al resto del país enviamos por mensajería.',
                },
                {
                    question: '¿Qué camisas de equipos hondureños tienen?',
                    answer: 'Olimpia y Motagua, además de la Selección de Honduras. Todas se piden por encargo.',
                },
                {
                    question: '¿Tienen camisas de Real Madrid, Barcelona y otros clubes?',
                    answer: 'Sí. Podés encargar camisas de Real Madrid, FC Barcelona, Manchester City, Liverpool, Arsenal, PSG, Bayern Munich, Juventus, Inter de Milán y más, y también de selecciones.',
                },
            ],
        },
        {
            id: 'pagos',
            title: 'Pagos',
            items: [
                {
                    question: '¿Cómo pago mi pedido?',
                    answer: 'Pagás el {anticipo} de los productos para encargar. El {saldo} restante y el envío, antes de la entrega o al recibir. Todo en lempiras. {formas_pago}',
                },
                {
                    question: '¿Cuándo confirman mi pago?',
                    answer: 'Subí tu comprobante al terminar el pedido o después, desde Rastreo. Lo revisamos en un plazo de {revision_pago}.',
                },
                {
                    question: '¿Puedo abonar el saldo antes de que llegue?',
                    answer: 'Sí, en cualquier momento, aunque el pedido venga en camino. Entrá a Rastreo con tu código para ver cuánto debés y subir tu comprobante.',
                },
            ],
        },
        {
            id: 'envios',
            title: 'Envíos',
            items: [
                {
                    question: '¿Cuánto tarda en llegar?',
                    answer: 'Llega a Honduras en {plazo} desde que confirmamos tu anticipo. Después, el envío nacional tarda {transito}.',
                },
                {
                    question: '¿Hacen envíos a todo Honduras?',
                    answer: 'Sí, a los 18 departamentos. {costo_envio}',
                },
            ],
        },
        {
            id: 'tallas',
            title: 'Tallas y versiones',
            items: [
                {
                    question: '¿Cuál es la diferencia entre versión Jugador y Aficionado?',
                    answer: 'La versión Jugador tiene corte ajustado, tela ligera y escudos termosellados. La Aficionado tiene corte recto, más cómodo, y escudos bordados.',
                },
                {
                    question: '¿Cómo sé qué talla pedir?',
                    answer: 'En cada producto está la guía de tallas. Medí una camisa que te quede bien y comparala con la tabla. Si dudás entre dos tallas, escribinos antes de pedir.',
                },
            ],
        },
        {
            id: 'cambios',
            title: 'Cambios y reclamos',
            items: [
                {
                    question: '¿Puedo cambiar la talla?',
                    answer: 'Sí, dentro de los {dias_cambio} después de recibirla, si no lleva nombre ni número y está nueva, con etiquetas y empaque. Los envíos del cambio corren por tu cuenta.',
                },
                {
                    question: '¿Se cambia una camisa con nombre o número?',
                    answer: 'No, porque se hace solo para vos. La excepción es un defecto de fábrica.',
                },
                {
                    question: 'Mi camisa llegó con un defecto, ¿qué hago?',
                    answer: 'Escribinos por WhatsApp dentro de las {horas_defecto} después de recibirla, con tu código de pedido y fotos del problema. Si es de fábrica, cubrimos la reposición y el envío.',
                },
                {
                    question: '¿Puedo cancelar mi pedido?',
                    answer: 'Solo antes de que lo encarguemos. Una vez confirmado el anticipo y enviada la orden ya no se cancela, salvo que la falla sea nuestra, como falta de disponibilidad.',
                },
            ],
        },
        {
            id: TRACKING_TOPIC_ID,
            title: 'Seguimiento',
            items: [
                {
                    question: '¿Dónde encuentro mi código de pedido?',
                    answer: 'En el correo que te llega al terminar la compra. Si no lo ves, revisá Spam o escribinos por WhatsApp.',
                },
                {
                    question: '¿Cómo sé en qué va mi pedido?',
                    answer: 'Entrá a Rastreo con tu código: ahí ves la etapa, lo que has pagado y lo que falta. También te avisamos cuando llega al país.',
                },
            ],
        },
    ],
};
