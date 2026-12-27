import { z } from 'zod';
import { SITE_CONFIG } from './site';

export const SOCIAL_LINKS_KEY = 'social_links';

/** Redes disponibles, en el orden en que se muestran. */
export const SOCIAL_NETWORKS = [
    { id: 'instagram', label: 'Instagram', host: 'instagram.com' },
    { id: 'facebook', label: 'Facebook', host: 'facebook.com' },
    { id: 'tiktok', label: 'TikTok', host: 'tiktok.com' },
] as const;

export type SocialNetworkId = (typeof SOCIAL_NETWORKS)[number]['id'];

function isProfileUrl(value: string, host: string): boolean {
    try {
        const url = new URL(value);
        const isHost = url.hostname === host || url.hostname.endsWith(`.${host}`);
        return url.protocol === 'https:' && isHost && url.pathname.length > 1;
    } catch {
        return false;
    }
}

/** Enlace al perfil; vacío oculta la red. Se puede pegar sin "https://". */
const profileUrl = (label: string, host: string) =>
    z
        .string()
        .trim()
        .max(200)
        .transform((value) => (value && !/^https?:\/\//i.test(value) ? `https://${value}` : value))
        .refine((value) => !value || isProfileUrl(value, host), `Pegá el enlace completo de tu perfil de ${label}`);

export const socialSettingsSchema = z.object({
    title: z.string().trim().min(1, 'Escribí el título de la franja').max(40, 'El título admite hasta 40 caracteres'),
    text: z.string().trim().max(90, 'El texto admite hasta 90 caracteres'),
    instagram: profileUrl('Instagram', 'instagram.com'),
    facebook: profileUrl('Facebook', 'facebook.com'),
    tiktok: profileUrl('TikTok', 'tiktok.com'),
});

export type SocialSettings = z.infer<typeof socialSettingsSchema>;

const INITIAL_HANDLE = '90mas5.store';

/** Punto de partida mientras el admin no haya guardado los suyos. */
export const INITIAL_SOCIAL_SETTINGS: SocialSettings = {
    title: 'Seguinos',
    text: `Nuevas camisas y entregas de ${SITE_CONFIG.name}`,
    instagram: `https://www.instagram.com/${INITIAL_HANDLE}`,
    facebook: `https://www.facebook.com/${INITIAL_HANDLE}`,
    tiktok: `https://www.tiktok.com/@${INITIAL_HANDLE}`,
};

/** Solo las redes que tienen enlace. */
export function getActiveNetworks(settings: SocialSettings) {
    return SOCIAL_NETWORKS.filter(({ id }) => settings[id]).map(({ id, label }) => ({ id, label, href: settings[id] }));
}
