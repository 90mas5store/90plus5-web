import { escapeHtml } from './templates';

export interface InboundEmail {
    from: string;
    to?: string[] | string;
    subject?: string;
    text?: string | null;
    html?: string | null;
    attachments?: Array<{ filename?: string | null }>;
}

const MAX_BODY = 20_000;

/** Solo el texto de un HTML ajeno. El resultado igual se escapa antes de mostrarse. */
function htmlToText(html: string): string {
    return html
        .replace(/<(style|script|head|title)\b[\s\S]*?<\/\1>/gi, '')
        .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&amp;/gi, '&')
        .replace(/[ \t]+/g, ' ')
        .replace(/\s*\n\s*\n\s*/g, '\n\n')
        .trim();
}

/**
 * Prepara un correo recibido para reenviarlo al dueño como texto plano y marcado como externo.
 * Sale desde la dirección de la tienda, así que nunca debe conservar el diseño ni los enlaces
 * disfrazados del remitente: parecería un mensaje propio.
 */
export function renderInboundEmail(email: InboundEmail): { subject: string; html: string; text: string } {
    const subject = (email.subject ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) || 'Sin asunto';
    const to = Array.isArray(email.to) ? email.to.join(', ') : email.to ?? '';
    const body = (email.text?.trim() || htmlToText(email.html ?? '')).slice(0, MAX_BODY)
        || 'No se pudo leer el mensaje. Abrilo en el panel de Resend, en la sección de correos recibidos.';
    const files = (email.attachments ?? []).map((file) => file.filename || 'sin nombre').join(', ');
    const warning = 'Correo externo. No abras enlaces ni compartas claves, códigos o datos de pago, aunque diga venir de la tienda, del banco o de un proveedor.';

    const rows: Array<[string, string]> = [['De', email.from], ['Para', to], ['Asunto', subject]];
    if (files) rows.push(['Adjuntos (verlos en Resend)', files]);

    return {
        subject: `[Externo] ${subject}`,
        text: [warning, rows.map(([label, value]) => `${label}: ${value}`).join('\n'), body].join('\n\n'),
        html: `<div style="font-family:sans-serif;padding:20px;color:#333;">
<p style="margin:0 0 16px;padding:12px;background:#fff4e5;border-left:4px solid #f59e0b;">${escapeHtml(warning)}</p>
${rows.map(([label, value]) => `<p style="margin:0 0 6px;"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`).join('\n')}
<div style="margin-top:16px;padding:15px;background:#f9f9f9;white-space:pre-wrap;">${escapeHtml(body)}</div>
</div>`,
    };
}
