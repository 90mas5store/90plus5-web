export const SITE_CONFIG = {
  name: "90+5 Store",
  nameShort: "90+5",
  domain: "90mas5.store",
  locale: "es_HN",
  currency: "HNL",
  country: "Honduras",
  location: "Tegucigalpa, Honduras",
  /** Mes de fundación (ISO 8601), para los datos estructurados. */
  foundingDate: "2026-04",
} as const;

/** Dominio canónico de producción, derivado de SITE_CONFIG.domain (única fuente). */
export const PRODUCTION_URL = `https://${SITE_CONFIG.domain}`;

const LOCAL_HOST_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?/i;

/**
 * Resuelve la URL pública del sitio.
 * - Usa NEXT_PUBLIC_SITE_URL si está definida.
 * - Nunca permite una URL local (localhost) en un despliegue de producción de Vercel:
 *   en ese caso cae al dominio canónico. Esto protege canonical, sitemap, robots,
 *   imágenes OG, links de correos y URLs de retorno de pagos.
 */
export function resolveSiteUrl(env: Record<string, string | undefined> = process.env): string {
  const raw = (env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  const isProduction =
    env.VERCEL_ENV === "production" ||
    env.NEXT_PUBLIC_VERCEL_ENV === "production" ||
    (env.NODE_ENV === "production" && Boolean(env.VERCEL));

  if (raw && !(isProduction && LOCAL_HOST_PATTERN.test(raw))) return raw;
  return PRODUCTION_URL;
}

export const SITE_URL = resolveSiteUrl({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  VERCEL_ENV: process.env.VERCEL_ENV,
  NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
  NODE_ENV: process.env.NODE_ENV,
  VERCEL: process.env.VERCEL,
});

/**
 * URL pública base para correos electrónicos (logos, imágenes y enlaces).
 * Los clientes de correo (Gmail, Outlook, Apple Mail) no pueden cargar
 * recursos desde localhost, por lo que en desarrollo local cae a PRODUCTION_URL.
 */
export const EMAIL_SITE_URL = LOCAL_HOST_PATTERN.test(SITE_URL)
  ? PRODUCTION_URL
  : SITE_URL;

/** Logo ligero (12 KB) para correos electrónicos; evita timeouts en el proxy de Gmail. */
export const EMAIL_LOGO_URL = `${EMAIL_SITE_URL}/logo-512.png`;

export const CONTACT = {
  email: "contacto@90mas5.store",
  notificationEmail:
    process.env.ADMIN_NOTIFICATION_EMAIL || "contacto@90mas5.store",
  alertEmail: "90mas5.store@gmail.com",
  phone: "+50432488860",
  phoneDisplay: "+504 3248-8860",
} as const;

/** Instagram, Facebook y TikTok se editan en el admin: ver `socialLinks.ts`. */
export const SOCIAL_LINKS = {
  whatsapp: "https://wa.me/50432488860",
  twitterHandle: "@90mas5store",
} as const;

export const SEO = {
  googleVerification: "CzTKVzB0AjaAMCpZbKFoVnPrICCmgkyRV70C5sJO8Qo",
  themeColor: "#E50914",
  /** Imagen por defecto para compartir (1200×630, JPG). */
  defaultOgImage: "/og-image.jpg",
  defaultOgImageAlt: "90+5 Store - Tienda Deportiva en Honduras",
  /** Título y descripción de la portada (también son los valores por defecto del sitio). */
  homeTitle: "90+5 Store | Camisas y Camisetas de Fútbol en Honduras",
  homeDescription:
    "Camisas y camisetas de fútbol versión jugador y aficionado en Honduras. Personalización con dorsal y parches, pedidos desde Tegucigalpa y envíos seguros a los 18 departamentos.",
  /** H1 de la portada: la consulta principal que queremos posicionar. */
  homeH1: "Camisas y camisetas de fútbol en Honduras · Tienda deportiva en Tegucigalpa",
  /** H1 por defecto del catálogo cuando no hay filtro activo. */
  catalogH1: "Camisas y camisetas de fútbol y ropa deportiva en Honduras",
  /** En Honduras se busca más "camisa" que "camiseta": los títulos usan las dos. */
  jerseyTerm: "Camisas y camisetas",
  jerseySingular: "Camisa",
  jerseyPlural: "Camisas",
  /** Complemento para categorías de ropa ("Fórmula 1 (F1): camisas y ropa en Honduras"). */
  apparelSuffix: "camisas y ropa",
  /** Sufijo geográfico para títulos de listados filtrados. */
  geoSuffix: "en Honduras",
  /** Google corta los títulos más largos que esto. */
  titleMaxLength: 65,
} as const;

/**
 * Fecha de última revisión de los textos legales (fecha legal, no temporada).
 * Única fuente para las 3 páginas legales; se muestra formateada ("diciembre de 2026").
 */
export const LEGAL = {
  lastUpdated: "2026-12-27",
} as const;

export function formatLegalDate(isoDate: string = LEGAL.lastUpdated): string {
  const formatted = new Intl.DateTimeFormat("es-HN", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`)
  );
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Cambios y garantía. Única fuente para la política de envíos y la ficha de producto. */
export const EXCHANGE_POLICY = {
  /** Días calendario para pedir cambio de talla después de recibir. */
  sizeChangeDays: 3,
  /** Horas para reportar un defecto de fábrica después de recibir. */
  defectReportHours: 48,
  /** Página donde se explican. */
  href: "/legal/envios",
} as const;

/** Plazos y horario de atención al cliente. */
export const SERVICE_TIMES = {
  /** Cuánto tarda el equipo en revisar un comprobante de transferencia. */
  proofReview: "24 horas",
  /** Horario de atención por WhatsApp. */
  whatsappHours: "todos los días, excepto de madrugada",
  /** Tránsito dentro del país, una vez despachado. */
  nationalTransit: "1 a 3 días hábiles",
  /** Plazo para enviar el comprobante antes de que el pedido se pueda cancelar. */
  proofDeadline: "48 horas",
} as const;
