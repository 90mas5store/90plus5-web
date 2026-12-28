import { SITE_CONFIG } from './site';
import { POLICY_VARIABLES, balancePercent, formatLeadTime, type OrderPolicy } from './orderPolicy';

/** Los tres pasos de comprar por encargo, con las reglas vigentes del admin. */
export function buildHowItWorks(policy: OrderPolicy) {
    return [
        {
            title: 'Elegí tu camisa',
            text: 'Equipo, versión y talla. Si querés, con nombre y número.',
        },
        {
            title: `Pagá el ${policy.depositPercent}% y la encargamos`,
            text: `Cerramos pedidos los días ${POLICY_VARIABLES.dias_cierre(policy)} de cada mes.`,
        },
        {
            title: `Llega en ${formatLeadTime(policy)}`,
            text: `Te avisamos por WhatsApp, pagás el ${balancePercent(policy)}% restante más el envío y te la mandamos a cualquier parte de ${SITE_CONFIG.country}.`,
        },
    ];
}
