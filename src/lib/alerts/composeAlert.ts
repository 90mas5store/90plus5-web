import type { EmailProduct, StoreEmailContent } from '@/lib/communications/storeEmail';
import { fillAlertVariables, type AlertKind, type AlertModel, type CustomerAlertsSettings } from '@/lib/config/customerAlerts';
import { EMAIL_SITE_URL } from '@/lib/config/site';
import { formatPrice } from '@/lib/products/price';

export const ALERT_FOOTER_NOTE = 'Recibís este correo porque pediste este aviso en la tienda.';

const EYEBROW: Record<AlertKind, string> = {
    cart: 'Tu carrito',
    closing: 'Cierre de pedidos',
    team: 'Recién llegados',
};

export const alertIconUrl = (kind: AlertKind) => `${EMAIL_SITE_URL}/email/${kind}.png`;

interface AlertContent {
    /** Ruta de la tienda a la que lleva el botón. */
    path: string;
    variables?: Record<string, string>;
    highlight?: string;
    products?: EmailProduct[];
}

/** Un aviso listo para enviar o previsualizar, con los textos del admin. */
export function composeAlert(kind: AlertKind, settings: CustomerAlertsSettings, content: AlertContent): StoreEmailContent {
    const { subject, heading, body, cta, image } = settings[kind];
    const fill = (value: string) => fillAlertVariables(value, content.variables ?? {});
    return {
        subject: fill(subject),
        heading: fill(heading),
        body: fill(body),
        ctaLabel: fill(cta),
        ctaUrl: `${EMAIL_SITE_URL}${content.path}`,
        footerNote: ALERT_FOOTER_NOTE,
        eyebrow: EYEBROW[kind],
        iconUrl: alertIconUrl(kind),
        bannerUrl: image || undefined,
        highlight: content.highlight,
        products: content.products,
    };
}

interface CartLine {
    equipo: string;
    modelo: string;
    talla: string;
    dorsalNumero?: string | null;
    dorsalNombre?: string | null;
    precio: number;
    cantidad: number;
    imagen: string;
}

const joinParts = (parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' · ');

export const cartEmailProduct = (item: CartLine): EmailProduct => {
    const dorsal = joinParts([item.dorsalNumero, item.dorsalNombre]).replace(' · ', ' ');
    return {
        name: joinParts([item.equipo, item.modelo]),
        detail: joinParts([
            item.talla && `Talla ${item.talla}`,
            dorsal && `Dorsal ${dorsal}`,
            item.cantidad > 1 && `x${item.cantidad}`,
            `L ${formatPrice(item.precio * item.cantidad)}`,
        ]),
        image: item.imagen,
    };
};

export const modelEmailProduct = (model: Omit<AlertModel, 'id'>): EmailProduct => ({
    name: joinParts([model.teams?.name, model.name]),
    image: model.image_url,
    path: `/producto/${model.slug}`,
});
