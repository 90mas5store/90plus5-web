import { EMAIL_LOGO_URL, EMAIL_SITE_URL, SITE_CONFIG, formatLeadTime } from '@/lib/config/site';
import { getWhatsappLink } from '@/lib/whatsapp';
import type { CampaignType, TemplateKey } from './types';

export interface TemplatePreset {
    key: TemplateKey;
    label: string;
    shortDescription: string;
    defaultCampaignType: CampaignType;
    badgeLabel: string;
    subject: string;
    heading: string;
    body: string;
    ctaLabel: string;
    ctaUrl: string;
}

export const COMMUNICATION_PRESETS: Record<TemplateKey, TemplatePreset> = {
    delay_apology: {
        key: 'delay_apology',
        label: 'Disculpa por retraso',
        shortDescription: 'Disculpa formal por demora en la entrega y compromiso de seguimiento',
        defaultCampaignType: 'transactional',
        badgeLabel: 'Aviso importante sobre tu pedido',
        subject: 'Actualización importante sobre tu pedido {{pedido}} – ' + SITE_CONFIG.name,
        heading: 'Te pedimos una sincera disculpa por la demora',
        body: [
            'Hola {{nombre}},',
            '',
            `Te escribimos de parte de **${SITE_CONFIG.name}** para ofrecerte una disculpa formal por el retraso en la entrega de tu pedido {{pedido}}. Sabemos que normalmente manejamos un plazo de ${formatLeadTime()} y en esta ocasión el tránsito logístico se ha extendido más de lo previsto.`,
            '',
            'Queremos darte total tranquilidad: **tu pedido sigue activo y en seguimiento prioritario** junto con nuestro proveedor y transporte. Te mantendremos informado por este mismo medio en cuanto tengamos el siguiente movimiento confirmado.',
            '',
            'Agradecemos de verdad tu paciencia y la confianza que depositaste en nosotros. Si tienes cualquier duda o prefieres hablar directamente con nuestro equipo, puedes responder a este correo o escribirnos por WhatsApp.',
        ].join('\n'),
        ctaLabel: 'Ver estado de mi pedido',
        ctaUrl: '',
    },
    batch_update: {
        key: 'batch_update',
        label: 'Actualización de lote',
        shortDescription: 'Informa avances del envío o llegada a Honduras al mismo grupo',
        defaultCampaignType: 'transactional',
        badgeLabel: 'Actualización de tu pedido',
        subject: 'Novedades sobre tu pedido {{pedido}} – ' + SITE_CONFIG.name,
        heading: 'Tenemos novedades sobre tu pedido',
        body: [
            'Hola {{nombre}},',
            '',
            'Tal como nos comprometimos, te compartimos una actualización sobre el estado de tu pedido {{pedido}}:',
            '',
            '**Estado actual:** [Describe aquí el avance real del lote, ej. ya fue despachado / se encuentra en tránsito hacia Honduras / llega esta semana].',
            '',
            'En cuanto tu camiseta esté lista para entrega en tienda o envío, te notificaremos de inmediato para coordinar contigo.',
            '',
            'Gracias nuevamente por tu comprensión y apoyo.',
        ].join('\n'),
        ctaLabel: 'Rastrear mi pedido',
        ctaUrl: '',
    },
    promotion: {
        key: 'promotion',
        label: 'Promoción / Novedad',
        shortDescription: 'Lanzamiento de colección oficial, descuentos o campañas especiales',
        defaultCampaignType: 'marketing',
        badgeLabel: 'Nueva Colección & Beneficios',
        subject: 'Nueva Colección Oficial disponible en ' + SITE_CONFIG.name,
        heading: 'Nuevas camisetas oficiales ya disponibles',
        body: [
            'Hola {{nombre}},',
            '',
            `Ya puedes explorar las novedades de nuestra **Colección Oficial** en ${SITE_CONFIG.name}, con versiones Jugador y Aficionado y personalización completa con dorsal y parches.`,
            '',
            'Aprovecha antes de que se agoten las tallas más buscadas y reserva con el 50% de anticipo desde cualquier punto de Honduras.',
        ].join('\n'),
        ctaLabel: 'Explorar catálogo',
        ctaUrl: `${EMAIL_SITE_URL}/catalogo`,
    },
    custom: {
        key: 'custom',
        label: 'Comunicado libre',
        shortDescription: 'Mensaje personalizado desde cero para cualquier aviso',
        defaultCampaignType: 'transactional',
        badgeLabel: SITE_CONFIG.name,
        subject: `Comunicado de ${SITE_CONFIG.name}`,
        heading: 'Información importante para ti',
        body: [
            'Hola {{nombre}},',
            '',
            'Escribe aquí tu mensaje para los clientes.',
        ].join('\n'),
        ctaLabel: 'Ir a la tienda',
        ctaUrl: EMAIL_SITE_URL,
    },
};

export function escapeHtml(str: string | number | undefined | null): string {
    if (str === undefined || str === null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

export function sanitizeEmailUrl(url: string | undefined | null): string {
    if (!url) return '';
    const trimmed = url.trim();
    if (trimmed.startsWith('/')) {
        return escapeHtml(`${EMAIL_SITE_URL}${trimmed}`);
    }
    if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
        return escapeHtml(trimmed);
    }
    return '';
}

export function formatShortOrderCode(orderId?: string | null): string {
    if (!orderId) return '';
    return `#${orderId.slice(0, 8).toUpperCase()}`;
}

export function extractFirstName(fullName?: string | null): string {
    const cleaned = (fullName || '').trim();
    if (!cleaned) return 'aficionado';
    return cleaned.split(/\s+/)[0];
}

export function interpolateVariables(
    text: string,
    vars: {
        customerName?: string | null;
        orderId?: string | null;
    }
): string {
    const firstName = extractFirstName(vars.customerName);
    const shortOrder = formatShortOrderCode(vars.orderId);

    return text
        .replace(/\{\{\s*nombre\s*\}\}/gi, firstName)
        .replace(/\{\{\s*pedido\s*\}\}/gi, shortOrder)
        .replace(/\s{2,}/g, (match, offset, full) => {
            // Preserva saltos de línea, colapsa espacios dobles si {{pedido}} quedó vacío
            return match.includes('\n') ? match : ' ';
        });
}

/**
 * Convierte texto plano con párrafos separados por línea vacía y **negritas** simples
 * en HTML seguro para clientes de correo.
 */
function formatBodyToHtml(rawBody: string): string {
    const normalized = rawBody.replace(/\r\n/g, '\n').trim();
    if (!normalized) return '';

    const paragraphs = normalized.split(/\n{2,}/);
    return paragraphs
        .map((paragraph) => {
            const escaped = escapeHtml(paragraph.trim());
            const withBold = escaped.replace(
                /\*\*([^*\n]+)\*\*/g,
                '<strong style="color:#ffffff;font-weight:700;">$1</strong>'
            );
            const withLineBreaks = withBold.replace(/\n/g, '<br/>');
            return `<p style="margin:0 0 16px;color:#cccccc;font-size:15px;line-height:1.65;">${withLineBreaks}</p>`;
        })
        .join('');
}

export interface RenderCommunicationOptions {
    campaignType: CampaignType;
    templateKey: TemplateKey;
    subject: string;
    heading: string;
    body: string;
    customerName?: string | null;
    orderId?: string | null;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    bannerUrl?: string | null;
    couponCode?: string | null;
    couponDiscountPct?: number | null;
    unsubscribeUrl?: string | null;
}

export function renderCommunicationHtml(options: RenderCommunicationOptions): {
    subject: string;
    html: string;
    text: string;
} {
    const preset = COMMUNICATION_PRESETS[options.templateKey] || COMMUNICATION_PRESETS.custom;

    const finalSubject = interpolateVariables(options.subject || preset.subject, {
        customerName: options.customerName,
        orderId: options.orderId,
    }).trim();

    const finalHeading = interpolateVariables(options.heading || preset.heading, {
        customerName: options.customerName,
        orderId: options.orderId,
    }).trim();

    const finalBody = interpolateVariables(options.body || '', {
        customerName: options.customerName,
        orderId: options.orderId,
    }).trim();

    const shortOrder = formatShortOrderCode(options.orderId);
    const trackingUrl = options.orderId
        ? `${EMAIL_SITE_URL}/rastreo?order=${encodeURIComponent(options.orderId)}`
        : '';

    // Si hay pedido y no se definió URL manual, el CTA apunta al rastreo del pedido
    const resolvedCtaUrlRaw = (options.ctaUrl || '').trim() || trackingUrl || '';
    const safeCtaUrl = sanitizeEmailUrl(resolvedCtaUrlRaw);
    const safeCtaLabel = escapeHtml((options.ctaLabel || '').trim());

    const safeBannerUrl = sanitizeEmailUrl(options.bannerUrl);
    const safeCouponCode = (options.couponCode || '').trim().toUpperCase();
    const safeUnsubscribeUrl =
        options.campaignType === 'marketing' ? sanitizeEmailUrl(options.unsubscribeUrl) : '';

    const whatsappMessage = shortOrder
        ? `Hola, recibí el correo sobre mi pedido ${shortOrder} y quisiera hacer una consulta.`
        : `Hola, recibí un correo de ${SITE_CONFIG.name} y quisiera hacer una consulta.`;
    const whatsappHref = escapeHtml(getWhatsappLink({ message: whatsappMessage }));

    const eyebrowColor =
        options.templateKey === 'delay_apology'
            ? '#fbbf24'
            : options.templateKey === 'promotion'
              ? '#E50914'
              : '#9ca3af';

    const bodyHtml = formatBodyToHtml(finalBody);

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(finalSubject)}</title>
</head>
<body style="margin:0;padding:0;background:#07080a;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#07080a;">
    <tr>
      <td align="center" style="padding:36px 14px 44px;">

        <!-- Logo -->
        <a href="${EMAIL_SITE_URL}" style="display:inline-block;margin-bottom:28px;text-decoration:none;">
          <img src="${EMAIL_LOGO_URL}" alt="${escapeHtml(SITE_CONFIG.name)}" width="96" height="96" style="display:block;border:0;border-radius:18px;" />
        </a>

        <!-- Card principal -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0d0f14;border-radius:22px;border:1px solid #22252d;overflow:hidden;">
          ${
              safeBannerUrl
                  ? `<tr>
            <td style="padding:0;background:#050608;">
              <img src="${safeBannerUrl}" alt="${escapeHtml(finalHeading)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;" />
            </td>
          </tr>`
                  : ''
          }
          <tr>
            <td style="padding:34px 28px 32px;">

              <!-- Encabezado editorial limpio (sin píldoras) -->
              <p style="margin:0 0 10px;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${eyebrowColor};">
                ${escapeHtml(preset.badgeLabel)}
              </p>

              <!-- Título -->
              <h1 style="margin:0 0 ${shortOrder ? '12px' : '22px'};font-size:24px;line-height:1.25;font-weight:900;color:#ffffff;letter-spacing:-0.02em;">
                ${escapeHtml(finalHeading)}
              </h1>

              ${
                  shortOrder
                      ? `<!-- Referencia del pedido en tipografía limpia con divisor -->
              <p style="margin:0 0 22px;padding-bottom:16px;border-bottom:1px solid #1e222b;color:#8b91a0;font-size:13px;font-weight:600;">
                Pedido <span style="color:#ffffff;font-family:Courier,monospace;font-weight:800;">${escapeHtml(shortOrder)}</span>
              </p>`
                      : ''
              }

              <!-- Cuerpo del mensaje -->
              <div style="margin-bottom:24px;">
                ${bodyHtml}
              </div>

              ${
                  safeCouponCode
                      ? `<!-- Cupón adjunto -->
              <div style="background:#141012;border:1.5px dashed #E50914;border-radius:16px;padding:22px 18px;text-align:center;margin:24px 0 26px;">
                <p style="margin:0;color:#a3a3a3;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">
                  Código exclusivo${options.couponDiscountPct ? ` · ${escapeHtml(options.couponDiscountPct)}% OFF` : ''}
                </p>
                <p style="margin:10px 0 0;font-family:Courier,monospace;font-size:28px;font-weight:900;color:#ffffff;letter-spacing:0.12em;">
                  ${escapeHtml(safeCouponCode)}
                </p>
              </div>`
                      : ''
              }

              ${
                  safeCtaUrl && safeCtaLabel
                      ? `<!-- CTA Principal -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0 12px;">
                <tr>
                  <td align="center">
                    <a href="${safeCtaUrl}" style="display:block;width:100%;box-sizing:border-box;background:#ffffff;color:#000000;text-decoration:none;padding:15px 20px;border-radius:12px;text-align:center;font-size:14px;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;">
                      ${safeCtaLabel}
                    </a>
                  </td>
                </tr>
              </table>`
                      : ''
              }

              <!-- Soporte WhatsApp -->
              <div style="margin-top:26px;padding-top:20px;border-top:1px solid #1e222b;text-align:center;">
                <p style="margin:0 0 8px;color:#7b8190;font-size:13px;">
                  ¿Tienes alguna consulta? Responde a este correo o escríbenos directo:
                </p>
                <a href="${whatsappHref}" style="color:#25D366;text-decoration:none;font-size:13px;font-weight:700;">
                  Contactar por WhatsApp &rarr;
                </a>
              </div>

            </td>
          </tr>
        </table>

        <!-- Footer -->
        <p style="margin:26px 0 6px;color:#5a6070;font-size:12px;text-align:center;line-height:1.5;">
          <strong style="color:#8a90a0;">${escapeHtml(SITE_CONFIG.name.toUpperCase())}</strong> · ${escapeHtml(SITE_CONFIG.location)}
        </p>
        ${
            safeUnsubscribeUrl
                ? `<p style="margin:6px 0 0;color:#4a5060;font-size:11px;text-align:center;">
          Recibes este correo porque compraste o te registraste en ${escapeHtml(SITE_CONFIG.name)}.
          <a href="${safeUnsubscribeUrl}" style="color:#8a90a0;text-decoration:underline;">Dejar de recibir promociones</a>
        </p>`
                : `<p style="margin:6px 0 0;color:#4a5060;font-size:11px;text-align:center;">
          Este es un aviso operativo sobre tu pedido en ${escapeHtml(SITE_CONFIG.name)}.
        </p>`
        }

      </td>
    </tr>
  </table>
</body>
</html>`;

    const textParts = [
        finalHeading,
        shortOrder ? `Pedido: ${shortOrder}` : '',
        '',
        finalBody.replace(/\*\*([^*\n]+)\*\*/g, '$1'),
        safeCouponCode
            ? `\nCódigo de descuento: ${safeCouponCode}${options.couponDiscountPct ? ` (${options.couponDiscountPct}% OFF)` : ''}`
            : '',
        resolvedCtaUrlRaw && options.ctaLabel
            ? `\n${options.ctaLabel}: ${resolvedCtaUrlRaw.startsWith('/') ? `${EMAIL_SITE_URL}${resolvedCtaUrlRaw}` : resolvedCtaUrlRaw}`
            : '',
        `\n${SITE_CONFIG.name} · ${SITE_CONFIG.location}`,
        options.campaignType === 'marketing' && options.unsubscribeUrl
            ? `Dejar de recibir promociones: ${options.unsubscribeUrl}`
            : '',
    ].filter((part) => part !== '');

    return {
        subject: finalSubject,
        html,
        text: textParts.join('\n'),
    };
}
