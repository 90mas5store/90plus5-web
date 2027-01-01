import { Resend } from "resend";
import { NO_BANK_ACCOUNTS_MESSAGE } from "@/lib/config/paymentCopy";
import { fetchBankAccounts } from "@/lib/config/banks.server";
import { getWhatsappLink } from "@/lib/whatsapp";
import { EMAIL_LOGO_URL, EMAIL_SITE_URL, SITE_CONFIG, CONTACT } from "@/lib/config/site";
import { shareImageUrl } from '@/lib/images/shareImage';

// 🛡️ C4 FIX: Escapar HTML para prevenir XSS en emails
function escapeHtml(str: string | number | undefined | null): string {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// 🛡️ Sanitizar URLs: solo permitir https:// para evitar javascript: y data: URIs
function sanitizeUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return escapeHtml(trimmed);
  }
  return '';
}

// const resend = new Resend(process.env.RESEND_API_KEY); // Movido dentro de la función para mayor robustez

interface OrderEmailProps {
  customerName: string;
  customerEmail: string;
  orderId: string;
  totalAmount: number;
  depositAmount: number;
  proofUploadUrl?: string;
  items: {
    name: string;
    team?: string;
    image?: string;
    quantity: number;
    details?: string;
  }[];
}

export const sendOrderConfirmationEmail = async ({
  customerName,
  customerEmail,
  orderId,
  totalAmount,
  depositAmount,
  proofUploadUrl,
  items,
}: OrderEmailProps) => {
  // Inicializar cliente aquí para evitar crash si falta la ENV al cargar el módulo
  const resend = new Resend(process.env.RESEND_API_KEY);

  // 🏦 Cuentas bancarias — obtenidas dinámicamente desde Supabase
  const bankAccounts = await fetchBankAccounts();
  const banksHtml = bankAccounts.length === 0
    ? `<p style="margin:0;color:#aaa;font-size:14px;">${NO_BANK_ACCOUNTS_MESSAGE}</p>`
    : bankAccounts.map(
    (bank) => {
      // Convertir rutas relativas a URLs absolutas para emails
      const logoUrl = bank.logo?.startsWith('/')
        ? `${EMAIL_SITE_URL}${bank.logo}`
        : bank.logo;

      return `
    <div style="background:#111;border:1px solid #222;border-radius:14px;padding:18px;margin-bottom:12px;display:flex;align-items:center;gap:16px;">
      <div style="flex:1;">
        <strong style="color:#fff;font-size:14px;display:block;margin-bottom:4px;">
          ${escapeHtml(bank.banco)}
        </strong>
        <p style="margin:0;color:#777;font-size:11px;text-transform:uppercase;">
          ${escapeHtml(bank.tipo)}
        </p>
      </div>
      <div style="text-align:right;">
        <p style="margin:0;color:#fff;font-family:Courier,monospace;font-size:17px;font-weight:700;">
          ${escapeHtml(bank.numero)}
        </p>
        <p style="margin:2px 0 0;color:#666;font-size:10px;">
          ${escapeHtml(bank.titular)}
        </p>
      </div>
    </div>
  `;
    }
  ).join("");

  // 👕 Productos
  const itemsHtml = items
    .map(
      (item) => {
        // Fix: Normalizar URL de imagen para que sea absoluta si es relativa
        const rawImageUrl = item.image?.startsWith('/')
          ? `${EMAIL_SITE_URL}${item.image}`
          : item.image && shareImageUrl(item.image);
        // 🛡️ Sanitizar URL de imagen
        const imageUrl = sanitizeUrl(rawImageUrl);

        return `
    <div style="display:flex;gap:16px;padding:18px 0;border-bottom:1px solid #222;">
      <div style="width:70px;height:70px;border-radius:10px;overflow:hidden;background:#000;border:1px solid #333;">
        ${imageUrl
            ? `<img src="${imageUrl}" style="width:100%;height:100%;object-fit:cover;" />`
            : `<div style="width:100%;height:100%;background:#111;"></div>`
          }
      </div>
      <div style="flex:1;">
        <p style="margin:0;color:#fff;font-size:14px;font-weight:700;">
          ${item.team ? `${escapeHtml(item.team)} – ` : ""}${escapeHtml(item.name)}
        </p>
        <p style="margin:6px 0;color:#aaa;font-size:12px;">
          ${escapeHtml(item.details || "Estándar")}
        </p>
        <p style="margin:0;color:#E50914;font-size:12px;font-weight:700;">
          Cantidad: ${escapeHtml(item.quantity)}
        </p>
      </div>
    </div>
  `;
      }
    )
    .join("");

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width" />
  <title>Confirmación de pedido</title>
</head>
<body style="margin:0;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 12px;">

        <!-- Logo -->
        <img src="${EMAIL_LOGO_URL}" alt="${SITE_CONFIG.name}" width="110" height="110" style="display:block;margin:0 auto 40px;border:0;border-radius:18px;" />

        <!-- Card -->
        <table width="100%" style="max-width:600px;background:#0a0a0a;border-radius:24px;border:1px solid #222;">
          <tr>
            <td style="padding:40px;">

              <!-- Header -->
              <h1 style="margin:0 0 10px;font-size:30px;font-weight:900;text-align:center;font-style:italic;">
                "Here we go!"
              </h1>

              <p style="margin:0 0 30px;color:#aaa;text-align:center;font-size:15px;">
                Jugada inicial ${escapeHtml(customerName.split(" ")[0])}, ya recibimos tu pedido.<br/>
                Ahora sos parte del equipo.<br/>
                <span style="display:inline-block;margin-top:10px;padding:6px 12px;background:#222;border-radius:8px;font-family:Courier,monospace;">
                  #${escapeHtml(orderId.slice(0, 8).toUpperCase())}
                </span>
              </p>

              <!-- Depósito -->
              <div style="background:#120202;border:1px solid #2a0b0d;border-radius:16px;padding:26px;text-align:center;margin-bottom:30px;">
                <p style="margin:0;color:#E50914;font-size:12px;font-weight:800;text-transform:uppercase;">
                  Balón al centro (Anticipo)
                </p>
                <p style="margin:12px 0 4px;font-size:36px;font-weight:900;">
                  L ${depositAmount.toLocaleString()}
                </p>
                <p style="margin:0;color:#999;font-size:14px;">
                  Mete el gol del anticipo para que empiece el partido.
                </p>
              </div>

              <!-- CTA Rastreo -->
              <p style="margin:0 0 15px;color:#aaa;font-size:14px;text-align:center;">
                No le perdás la pista a tu fichaje.
              </p>

              <a href="${EMAIL_SITE_URL}/rastreo?order=${escapeHtml(orderId)}"
                 style="display:block;background:#fff;color:#000;text-decoration:none;
                        padding:18px 0;border-radius:14px;
                        text-align:center;font-weight:900;
                        text-transform:uppercase;margin-bottom:12px;">
                Seguir la jugada
              </a>

              ${proofUploadUrl ? `
              <!-- CTA Subir Comprobante -->
              <a href="${sanitizeUrl(proofUploadUrl)}"
                 style="display:block;background:#E50914;color:#fff;text-decoration:none;
                        padding:18px 0;border-radius:14px;
                        text-align:center;font-weight:900;
                        text-transform:uppercase;margin-bottom:40px;
                        letter-spacing:0.05em;">
                Subir comprobante de pago
              </a>
              ` : `<div style="margin-bottom:40px;"></div>`}

              <!-- Bancos -->
              <h3 style="margin:0 0 16px;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
                Taquilla de Pago (Cuentas)
              </h3>

              ${banksHtml}

              <!-- Productos -->
              <h3 style="margin:40px 0 16px;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
                Alineación (Resumen)
              </h3>

              ${itemsHtml}

              <!-- Total -->
              <table width="100%" style="margin-top:20px;border-top:1px solid #333;padding-top:16px;">
                <tr>
                  <td style="color:#777;font-size:14px;">Total del pedido</td>
                  <td align="right" style="font-size:20px;font-weight:900;">
                    L ${totalAmount.toLocaleString()}
                  </td>
                </tr>
              </table>

              <!-- WhatsApp soporte -->
              <a href="${escapeHtml(getWhatsappLink({ message: `Qué ondas, tengo una consulta sobre mi pedido #${orderId.slice(0, 8).toUpperCase()}` }))}"
                 style="display:block;margin-top:30px;text-align:center;
                        color:#25D366;text-decoration:none;font-size:13px;font-weight:700;">
                ¿Consultas al árbitro? Escribinos por WhatsApp
              </a>

            </td>
          </tr>
        </table>

        <!-- Footer -->
        <p style="margin-top:40px;color:#444;font-size:12px;text-align:center;">
          <strong>90+5 STORE</strong><br/>
          ${SITE_CONFIG.location}
        </p>

      </td>
    </tr>
  </table>
</body>
</html>
`;

  try {
    const data = await resend.emails.send({
      from: `${SITE_CONFIG.name} <${CONTACT.email}>`,
      to: [customerEmail],
      subject: `Pedido confirmado #${orderId.slice(0, 8).toUpperCase()} – 90+5 Store`,
      html: htmlContent,
    });

    return { success: true, data };
  } catch (error: unknown) {
    // 🛡️ M8 FIX: Detectar errores de quota/rate limit de Resend
    const errMsg = error instanceof Error ? error.message : String(error);
    if (errMsg.includes('rate_limit') || errMsg.includes('quota') || errMsg.includes('429')) {
      console.error('⚠️ EMAIL QUOTA: Límite de envío de Resend alcanzado:', errMsg);
    } else {
      console.error('Error enviando correo:', error);
    }
    return { success: false, error };
  }
};

export const sendOrderStatusUpdateEmail = async ({
  customerName,
  customerEmail,
  orderId,
  status,
}: {
  customerName: string;
  customerEmail: string;
  orderId: string;
  status: string;
}) => {
  const resend = new Resend(process.env.RESEND_API_KEY);

  let statusConfig = {
    subject: `Actualización del partido #${orderId.slice(0, 8).toUpperCase()}`,
    title: 'Cambio táctico',
    message: `El estado de tu pedido ha cambiado a: ${status}.`,
  };

  switch (status) {
    case 'deposit_paid':
      statusConfig = {
        subject: '¡Anticipo anotado! A calentar',
        title: '¡Gol del Anticipo!',
        message: '¡Golazo del primero! Hemos validado tu anticipo. El equipo entra en calor y tu pedido ya está en marcha.',
      };
      break;
    case 'processing':
      statusConfig = {
        subject: 'Tu pedido está en producción',
        title: 'Pedido al Proveedor',
        message: 'Mandamos tu fichaje a la fábrica. Están confeccionando tu camisa con todos los detalles que pediste.',
      };
      break;
    case 'in_transit':
    case 'shipped_to_hn':
      statusConfig = {
        subject: '¡Tu producto viaja hacia 90+5!',
        title: 'En Tránsito',
        message: 'Tu producto ya salió al campo y viene volando en avión para llegar pronto a la cancha.',
      };
      break;
    case 'ready_for_delivery':
      statusConfig = {
        subject: '¡Tu pedido está listo!',
        title: 'Listo para Despachar',
        message: 'A punto de terminar el partido. Ya tenemos tu camisa en nuestras manos y lista para la jugada final.',
      };
      break;
    case 'pending_second_payment':
      statusConfig = {
        subject: 'Falta poco: Segundo Pago Pendiente',
        title: 'Pendiente a Saldo',
        message: '¡Tiempo extra! Ayudanos a cancelar el saldo pendiente para que tu pedido corra hacia vos y metamos el último gol.',
      };
      break;
    case 'shipped_to_costumer':
      statusConfig = {
        subject: '¡Tu pedido salta a la cancha!',
        title: '¡Contragolpe letal!',
        message: 'Contragolpe letal, tu pedido va en ruta directo a entregarte. Atento a la jugada que llega pronto.',
      };
      break;
    case 'completed':
    case 'paid_full':
      statusConfig = {
        subject: '¡Victoria! Pedido entregado',
        title: '¡Partido Ganado!',
        message: 'El pitazo final. Pedido entregado exitosamente. ¡Gracias por fichar con nosotros para esta temporada!',
      };
      break;
    case 'Cancelled':
      statusConfig = {
        subject: 'Tarjeta Roja: Pedido Cancelado',
        title: 'Partido Suspendido',
        message: 'Tarjeta roja directa. Tuvimos que suspender tu pedido. Si crees que fue un error del árbitro (nosotros), escribinos para revisar el VAR.',
      };
      break;
  }

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width" />
  <title>${statusConfig.subject}</title>
</head>
<body style="margin:0;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 12px;">
        <img src="${EMAIL_LOGO_URL}" alt="${SITE_CONFIG.name}" width="84" height="84" style="display:block;margin:0 auto 40px;border:0;border-radius:16px;" />
        <table width="100%" style="max-width:500px;background:#0a0a0a;border-radius:24px;border:1px solid #222;">
          <tr>
            <td style="padding:40px;text-align:center;">
              <h1 style="margin:0 0 10px;font-size:28px;font-weight:900;">
                ${escapeHtml(statusConfig.title)}
              </h1>
              <p style="margin:0 0 20px;color:#aaa;font-size:16px;line-height:1.5;">
                Jugada inicial ${escapeHtml(customerName.split(" ")[0])},<br/>
                ${escapeHtml(statusConfig.message)}
              </p>
              
              ${(status === "pending_second_payment" || status === "ready_for_delivery" || status === "pending_payment_50") ? `
              <a href="${EMAIL_SITE_URL}/pagar/${escapeHtml(orderId)}"
                 style="display:block;background:#E50914;color:#fff;text-decoration:none;
                        padding:16px 0;border-radius:12px;
                        font-weight:900;text-transform:uppercase;margin-top:26px;">
                Pagar o abonar saldo
              </a>
              ` : ""}

              <a href="${EMAIL_SITE_URL}/rastreo?order=${escapeHtml(orderId)}"
                 style="display:block;background:#fff;color:#000;text-decoration:none;
                        padding:16px 0;border-radius:12px;
                        font-weight:900;text-transform:uppercase;margin-top:${(status === "pending_second_payment" || status === "ready_for_delivery" || status === "pending_payment_50") ? "12px" : "30px"};">
                Ver marcador (Rastreo)
              </a>
            </td>
          </tr>
        </table>
        <p style="margin-top:30px;color:#444;font-size:12px;text-align:center;">
          <strong>90+5 STORE</strong>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  try {
    const data = await resend.emails.send({
      from: `${SITE_CONFIG.name} <${CONTACT.email}>`,
      to: [customerEmail],
      subject: statusConfig.subject,
      html: htmlContent,
    });
    return { success: true, data };
  } catch (error: unknown) {
    // 🛡️ M8 FIX: Detectar errores de quota/rate limit de Resend
    const errMsg = error instanceof Error ? error.message : String(error);
    if (errMsg.includes('rate_limit') || errMsg.includes('quota') || errMsg.includes('429')) {
      console.error('⚠️ EMAIL QUOTA: Límite de envío de Resend alcanzado:', errMsg);
    } else {
      console.error('Error enviando actualización:', error);
    }
    return { success: false, error };
  }
};

export const sendPaymentReceivedEmail = async ({
  customerName,
  customerEmail,
  orderId,
  amountPaid,
  totalAmount,
  totalPaid,
  remainingBalance,
  currentStatusLabel,
  paymentMethod,
  paymentReference,
}: {
  customerName: string;
  customerEmail: string;
  orderId: string;
  amountPaid: number;
  totalAmount: number;
  totalPaid: number;
  remainingBalance: number;
  currentStatusLabel: string;
  paymentMethod?: string;
  paymentReference?: string;
}) => {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const shortId = orderId.slice(0, 8).toUpperCase();
  const isFullyPaid = remainingBalance <= 0.01;
  const firstName = escapeHtml(customerName.split(" ")[0] || "Crack");

  const subject = isFullyPaid
    ? `¡Pedido #${shortId} 100% Saldado!`
    : `¡Abono confirmado en tu pedido #${shortId}!`;

  const headline = isFullyPaid
    ? "¡Saldo Completado!"
    : "¡Abono Confirmado!";

  const introMessage = isFullyPaid
    ? `Recibimos tu pago de <strong>L ${amountPaid.toLocaleString("es-HN")}</strong>. Tu pedido queda <strong>100% saldado</strong> y no necesitás realizar ningún pago adicional.`
    : `Recibimos tu abono de <strong>L ${amountPaid.toLocaleString("es-HN")}</strong>. Ya quedó acreditado correctamente a tu pedido.`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 12px;">
        <img src="${EMAIL_LOGO_URL}" alt="${SITE_CONFIG.name}" width="84" height="84" style="display:block;margin:0 auto 32px;border:0;border-radius:16px;" />
        <table width="100%" style="max-width:540px;background:#0a0a0a;border-radius:24px;border:1px solid #222;">
          <tr>
            <td style="padding:36px;">
              <div style="text-align:center;margin-bottom:20px;">
                <span style="display:inline-block;padding:6px 14px;border-radius:999px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1px;${isFullyPaid ? "background:#052e16;color:#4ade80;border:1px solid #166534;" : "background:#172554;color:#60a5fa;border:1px solid #1e40af;"}">
                  ${isFullyPaid ? "✓ 100% Saldado" : "Abono Verificado"}
                </span>
              </div>

              <h1 style="margin:0 0 12px;font-size:28px;font-weight:900;text-align:center;color:#fff;">
                ${headline}
              </h1>

              <p style="margin:0 0 24px;color:#aaa;font-size:15px;line-height:1.6;text-align:center;">
                Hola ${firstName},<br/>
                ${introMessage}
              </p>

              <div style="background:#111;border:1px solid #222;border-radius:16px;padding:20px;margin-bottom:24px;">
                <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
                  <tr>
                    <td style="padding:6px 0;color:#888;">Pedido</td>
                    <td align="right" style="padding:6px 0;color:#fff;font-family:Courier,monospace;font-weight:700;">#${escapeHtml(shortId)}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;color:#888;">Estado actual</td>
                    <td align="right" style="padding:6px 0;color:#fff;font-weight:700;">${escapeHtml(currentStatusLabel)}</td>
                  </tr>
                  ${paymentMethod ? `
                  <tr>
                    <td style="padding:6px 0;color:#888;">Método</td>
                    <td align="right" style="padding:6px 0;color:#ccc;">${escapeHtml(paymentMethod)}${paymentReference ? ` · Ref: ${escapeHtml(paymentReference)}` : ""}</td>
                  </tr>` : ""}
                  <tr>
                    <td colspan="2" style="padding:8px 0;"><div style="height:1px;background:#222;"></div></td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;color:#888;">Total del pedido</td>
                    <td align="right" style="padding:6px 0;color:#fff;font-family:Courier,monospace;font-weight:700;">L ${totalAmount.toLocaleString("es-HN")}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;color:#4ade80;font-weight:700;">Total pagado</td>
                    <td align="right" style="padding:6px 0;color:#4ade80;font-family:Courier,monospace;font-weight:800;">L ${totalPaid.toLocaleString("es-HN")}</td>
                  </tr>
                  <tr>
                    <td style="padding:8px 0 2px;color:${isFullyPaid ? "#4ade80" : "#fb923c"};font-weight:800;">Saldo pendiente</td>
                    <td align="right" style="padding:8px 0 2px;color:${isFullyPaid ? "#4ade80" : "#fb923c"};font-family:Courier,monospace;font-size:16px;font-weight:900;">
                      ${isFullyPaid ? "L 0 (Saldado)" : `L ${remainingBalance.toLocaleString("es-HN")}`}
                    </td>
                  </tr>
                </table>
              </div>

              <a href="${EMAIL_SITE_URL}/rastreo?order=${escapeHtml(orderId)}"
                 style="display:block;background:#fff;color:#000;text-decoration:none;
                        padding:16px 0;border-radius:12px;text-align:center;
                        font-weight:900;text-transform:uppercase;font-size:14px;">
                Ver estado de mi pedido
              </a>
              ${!isFullyPaid ? `
              <a href="${EMAIL_SITE_URL}/pagar/${escapeHtml(orderId)}"
                 style="display:block;background:#161616;color:#fff;text-decoration:none;
                        padding:14px 0;border-radius:12px;text-align:center;border:1px solid #333;
                        font-weight:800;text-transform:uppercase;font-size:13px;margin-top:10px;">
                Abonar o saldar el resto
              </a>
              ` : ""}
            </td>
          </tr>
        </table>
        <p style="margin-top:28px;color:#444;font-size:12px;text-align:center;">
          <strong>90+5 STORE</strong> · Camisas de Fútbol
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  try {
    const data = await resend.emails.send({
      from: `${SITE_CONFIG.name} <${CONTACT.email}>`,
      to: [customerEmail],
      subject,
      html: htmlContent,
    });
    return { success: true, data };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    if (errMsg.includes('rate_limit') || errMsg.includes('quota') || errMsg.includes('429')) {
      console.error('⚠️ EMAIL QUOTA: Límite de envío de Resend alcanzado:', errMsg);
    } else {
      console.error('Error enviando correo de confirmación de pago:', error);
    }
    return { success: false, error };
  }
};

export const sendAdminNewOrderEmail = async ({
  customerName,
  customerEmail,
  orderId,
  totalAmount,
  items,
}: {
  customerName: string;
  customerEmail: string;
  orderId: string;
  totalAmount: number;
  items: Array<Record<string, unknown>>;
}) => {
  const resend = new Resend(process.env.RESEND_API_KEY);
  // 🛡️ A7 FIX: Email configurable via ENV, no hardcodeado
  const adminEmail = CONTACT.notificationEmail;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head><title>Nuevo Pedido</title></head>
<body style="font-family:sans-serif;color:#333;">
  <h1>¡Nuevo Fichaje!</h1>
  <p>Has recibido un nuevo pedido de <strong>${escapeHtml(customerName)}</strong>.</p>
  <p><strong>ID:</strong> ${escapeHtml(orderId)}</p>
  <p><strong>Total:</strong> L ${escapeHtml(totalAmount.toLocaleString())}</p>
  
  <h3>Alineación (Productos):</h3>
  <ul>
    ${items.map(i => `<li>${escapeHtml(i.quantity as number)}x ${escapeHtml((i.team as string) || '')} ${escapeHtml(i.name as string)} (${escapeHtml((i.details as string) || 'Estándar')})</li>`).join('')}
  </ul>

  <p>
    <a href="${EMAIL_SITE_URL}/admin/orders/${escapeHtml(orderId)}">Ver pedido en Admin</a>
  </p>
</body>
</html>
  `;

  try {
    await resend.emails.send({
      from: `${SITE_CONFIG.name} System <${CONTACT.email}>`,
      to: [adminEmail],
      subject: `Nuevo Pedido #${orderId.slice(0, 8)} - L ${totalAmount}`,
      html: htmlContent,
    });
  } catch (error: unknown) {
    // 🛡️ M8 FIX: Detectar errores de quota/rate limit de Resend
    const errMsg = error instanceof Error ? error.message : String(error);
    if (errMsg.includes('rate_limit') || errMsg.includes('quota') || errMsg.includes('429')) {
      console.error('⚠️ EMAIL QUOTA: Límite de envío de Resend alcanzado:', errMsg);
    } else {
      console.error('Error sending admin notification:', error);
    }
  }
};

export const sendVipRewardEmail = async ({
  customerName,
  customerEmail,
  couponCode,
  discountPct,
  totalJerseys,
}: {
  customerName: string;
  customerEmail: string;
  couponCode: string;
  discountPct: number;
  totalJerseys: number;
}) => {
  const resend = new Resend(process.env.RESEND_API_KEY);

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width" />
  <title>¡Premio VIP 90+5 Store!</title>
</head>
<body style="margin:0;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 12px;">
        <img src="${EMAIL_LOGO_URL}" alt="${SITE_CONFIG.name}" width="96" height="96" style="display:block;margin:0 auto 30px;border:0;border-radius:18px;" />
        <table width="100%" style="max-width:550px;background:#0a0a0a;border-radius:24px;border:1px solid #333;box-shadow:0 10px 30px rgba(0,0,0,0.8);">
          <tr>
            <td style="padding:40px;text-align:center;">
              <div style="display:inline-block;padding:8px 16px;background:#E50914;color:#fff;font-weight:900;border-radius:20px;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin-bottom:20px;">
                Recompensa VIP 90+5
              </div>
              <h1 style="margin:0 0 10px;font-size:28px;font-weight:900;color:#fff;">
                ¡Felicidades, ${escapeHtml(customerName.split(" ")[0])}!
              </h1>
              <p style="margin:0 0 25px;color:#aaa;font-size:15px;line-height:1.5;">
                Has alcanzado tu <strong>camisa #${totalJerseys}</strong> acumulada en 90+5 Store.<br/>
                Como agradecimiento a tu fidelidad, te premiamos con este cupón especial:
              </p>

              <div style="background:#141414;border:2px dashed #E50914;border-radius:18px;padding:24px;margin-bottom:30px;">
                <p style="margin:0;color:#888;font-size:12px;font-weight:700;text-transform:uppercase;">
                  Tu código de descuento exclusivo (${discountPct}% OFF)
                </p>
                <p style="margin:10px 0 0;font-family:Courier,monospace;font-size:32px;font-weight:900;color:#fff;letter-spacing:2px;">
                  ${escapeHtml(couponCode)}
                </p>
              </div>

              <a href="${EMAIL_SITE_URL}"
                 style="display:block;background:#fff;color:#000;text-decoration:none;
                        padding:18px 0;border-radius:14px;
                        font-weight:900;text-transform:uppercase;font-size:15px;">
                Usar mi cupón en la tienda
              </a>
            </td>
          </tr>
        </table>
        <p style="margin-top:30px;color:#555;font-size:12px;text-align:center;">
          <strong>90+5 STORE</strong> · Camisas por encargo en Honduras
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  try {
    const data = await resend.emails.send({
      from: `${SITE_CONFIG.name} VIP <${CONTACT.email}>`,
      to: [customerEmail],
      subject: `¡Premio VIP 90+5! Tu cupón por tu camisa #${totalJerseys}`,
      html: htmlContent,
    });
    return { success: true, data };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('Error enviando correo VIP:', errMsg);
    return { success: false, error: errMsg };
  }
};
