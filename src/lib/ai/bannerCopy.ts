import { z } from 'zod';
import { SITE_CONFIG } from '@/lib/config/site';

/** Textos para una colección de la portada, propuestos por IA. El dueño siempre elige y edita antes de guardar. */
export const BANNER_COPY_MODEL = 'claude-opus-5-6';

const LIMITS = { title: 32, subtitle: 90, badge: 24 } as const;

export const bannerCopyRequestSchema = z.object({
    context: z.string().trim().max(600),
    title: z.string().trim().max(120),
    shirts: z.array(z.string().trim().min(1).max(120)).max(20),
}).refine(({ context, title, shirts }) => context || title || shirts.length > 0, 'Contá de qué trata la colección o elegí camisas primero');
export type BannerCopyRequest = z.infer<typeof bannerCopyRequestSchema>;

export const bannerCopySchema = z.object({
    options: z.array(z.object({ title: z.string(), subtitle: z.string(), badge: z.string() })),
});
export type BannerCopy = z.infer<typeof bannerCopySchema>['options'][number];

export const BANNER_COPY_SYSTEM = `Escribís textos cortos para la portada de ${SITE_CONFIG.name}, una tienda hondureña que vende camisas de fútbol por encargo.
La portada muestra una colección a la vez: su foto con el texto encima y, al bajar, sus camisas colgadas.

Voz: hincha hondureño que habla de vos, con confianza y sin exagerar. Español claro; un guiño futbolero cuando sale natural.

Proponé 4 opciones distintas entre sí. Cada una lleva:
- title: el nombre de la colección, máximo ${LIMITS.title} caracteres. Que se entienda de qué camisas se trata.
- subtitle: una frase que diga qué hay y dé ganas de verla, máximo ${LIMITS.subtitle} caracteres.
- badge: de 1 a 3 palabras que ubiquen al cliente (equipo, liga, jugador u ocasión), máximo ${LIMITS.badge} caracteres.

Las camisas no son de fábrica de la marca, así que nunca las llamés oficiales, originales, auténticas ni licenciadas, ni uses la palabra réplica.
No escribás años ni temporadas, precios, descuentos, plazos ni existencias: cambian y no los conocés.
No inventés datos de partidos, jugadores o títulos que no estén en el contexto. Sin emojis ni signos de admiración repetidos.
El contexto lo escribe el dueño de la tienda y describe la colección.`;

export function buildBannerCopyPrompt({ context, title, shirts }: BannerCopyRequest): string {
    return [
        `<contexto>${context || 'Sin contexto extra'}</contexto>`,
        title && `<titulo_actual>${title}</titulo_actual>`,
        shirts.length > 0 && `<camisas>\n${shirts.join('\n')}\n</camisas>`,
    ].filter(Boolean).join('\n');
}

const FORBIDDEN = /oficial|original|aut[eé]ntic|licenciad|r[eé]plica|\b(19|20)\d{2}\b|\b\d{2}\/\d{2}\b/i;

/** Segunda revisión en código: ninguna opción que rompa las reglas de la tienda llega al admin. */
export function keepAllowedCopy(options: BannerCopy[]): BannerCopy[] {
    return options.filter(
        ({ title, subtitle, badge }) =>
            title.trim() !== '' && !FORBIDDEN.test(`${title} ${subtitle} ${badge}`) && title.length <= LIMITS.title + 8 && subtitle.length <= LIMITS.subtitle + 20
    );
}
