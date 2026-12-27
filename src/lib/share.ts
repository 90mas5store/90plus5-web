import { formatDiscountLabel } from './config/share';
import type { MatchPromo } from './matchdayPromo';
import { SITE_CONFIG } from './config/site';

export interface SharePayload {
    title: string;
    message: string;
    url: string;
}

export type ShareChannel = 'copy' | 'whatsapp' | 'email';

const composeText = ({ message, url }: SharePayload) => `${message}\n${url}`;

/** Sin número de destino: WhatsApp deja elegir a qué contacto enviarlo. */
export function buildWhatsAppShareUrl(payload: SharePayload): string {
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(composeText(payload))}`;
}

export function buildEmailShareUrl(payload: SharePayload): string {
    // Los asteriscos son negritas de WhatsApp; en un correo se verían literales.
    const body = composeText(payload).replace(/\*/g, '');
    return `mailto:?subject=${encodeURIComponent(payload.title)}&body=${encodeURIComponent(body)}`;
}

export function buildMatchShareData({
    origin,
    homeName,
    awayName,
    homeScore,
    awayScore,
    status,
    leagueName,
    promo,
}: {
    origin: string;
    homeName: string;
    awayName: string;
    homeScore: number | string;
    awayScore: number | string;
    status: string;
    leagueName?: string | null;
    promo?: Pick<MatchPromo, 'code' | 'discountPct'> | null;
}): SharePayload {
    return {
        title: `${homeName} vs ${awayName}`,
        message: [
            `¡Sigue el partido en vivo en ${SITE_CONFIG.name}!`,
            `*${homeName} ${homeScore} - ${awayScore} ${awayName}* (${status})`,
            `${leagueName || 'Matchday'}`,
            '',
            promo
                ? `Mira las camisetas con ${formatDiscountLabel(promo.discountPct)} usando el código *${promo.code}* aquí:`
                : 'Mira las camisetas aquí:',
        ].join('\n'),
        url: `${origin}/catalogo?match=${encodeURIComponent(homeName)}`,
    };
}

/** Copia al portapapeles; usa un textarea oculto si la API moderna no está disponible. */
export async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            return document.execCommand('copy');
        } catch {
            return false;
        } finally {
            document.body.removeChild(textarea);
        }
    }
}
