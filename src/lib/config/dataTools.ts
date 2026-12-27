/**
 * Lista real de servicios que tratan datos del cliente, para la política de privacidad.
 * `active` depende de lo configurado en este despliegue: lo que no se usa no se anuncia.
 */
export interface DataTool {
    name: string;
    purpose: string;
    active: boolean;
}

/** Necesarios para que la tienda funcione. */
export function getEssentialTools(cardEnabled: boolean): DataTool[] {
    return [
        { name: 'Supabase', purpose: 'Guarda los pedidos y los comprobantes.', active: true },
        { name: 'Vercel', purpose: 'Aloja el sitio.', active: true },
        { name: 'Resend', purpose: 'Envía los correos de tu pedido.', active: Boolean(process.env.RESEND_API_KEY) },
        {
            name: 'Upstash',
            purpose: 'Limita los intentos repetidos desde una misma conexión, para evitar abusos.',
            active: Boolean(process.env.UPSTASH_REDIS_REST_URL),
        },
        {
            name: 'Sentry',
            purpose: 'Avisa cuando algo falla en la página.',
            active: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
        },
        { name: 'Pasarela de pago', purpose: 'Procesa los cobros con tarjeta.', active: cardEnabled },
        { name: 'Mensajería nacional', purpose: 'Recibe nombre, teléfono y dirección para entregarte.', active: true },
    ].filter(({ active }) => active);
}

/** Solo funcionan si el cliente acepta. */
export function getMeasurementTools(): DataTool[] {
    return [
        {
            name: 'Medición propia',
            purpose: 'Páginas y productos vistos, búsquedas, tipo de dispositivo y ciudad aproximada. No guarda tu nombre.',
            active: true,
        },
        { name: 'Vercel Analytics y Speed Insights', purpose: 'Visitas y velocidad de carga.', active: true },
        {
            name: 'Google Analytics',
            purpose: 'Cómo se usa la tienda y de dónde llegan las visitas.',
            active: Boolean(process.env.NEXT_PUBLIC_GA_ID),
        },
        {
            name: 'Meta Pixel',
            purpose: 'Resultados de anuncios en Facebook e Instagram.',
            active: Boolean(process.env.NEXT_PUBLIC_FB_PIXEL_ID),
        },
        {
            name: 'Microsoft Clarity',
            purpose: 'Mapas de clics y grabaciones de uso de la página.',
            active: Boolean(process.env.NEXT_PUBLIC_CLARITY_ID),
        },
        {
            name: 'Repetición de errores de Sentry',
            purpose: 'Reproduce, con los textos ocultos, lo que pasó antes de una falla.',
            active: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
        },
    ].filter(({ active }) => active);
}
