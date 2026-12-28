import { renderCommunicationHtml } from './templates';

export interface EmailProduct {
    name: string;
    /** Talla, dorsal, precio… */
    detail?: string;
    image?: string | null;
    /** Ruta en la tienda; sin ella el artículo no lleva enlace. */
    path?: string;
}

export interface StoreEmailContent {
    subject: string;
    heading: string;
    body: string;
    ctaLabel: string;
    ctaUrl: string;
    /** Por qué le llega, al pie del correo. */
    footerNote: string;
    /** Tema del correo, arriba del título, con su ícono. */
    eyebrow?: string;
    iconUrl?: string;
    /** Foto grande de arriba. */
    bannerUrl?: string;
    /** El dato que importa, en grande (ej. la fecha de cierre). */
    highlight?: string;
    products?: EmailProduct[];
}

/** Arma el correo. La vista previa del admin y el envío real usan esta misma función. */
export function renderStoreEmail(content: StoreEmailContent, unsubscribeUrl: string | null) {
    return renderCommunicationHtml({
        ...content,
        campaignType: unsubscribeUrl ? 'marketing' : 'transactional',
        templateKey: 'custom',
        unsubscribeUrl,
    });
}
