import { createAdminClient } from '@/lib/supabase/admin';
import {
    INITIAL_SOCIAL_SETTINGS,
    SOCIAL_LINKS_KEY,
    socialSettingsSchema,
    type SocialSettings,
} from '@/lib/config/socialLinks';

/** Redes guardadas en el admin. Lanza un error si no se pueden leer. */
export async function requireSocialSettings(): Promise<SocialSettings> {
    const { data, error } = await createAdminClient()
        .from('store_settings')
        .select('value')
        .eq('key', SOCIAL_LINKS_KEY)
        .maybeSingle();

    if (error) throw new Error(`No se pudieron leer las redes sociales: ${error.message}`);
    return data?.value ? socialSettingsSchema.parse(data.value) : INITIAL_SOCIAL_SETTINGS;
}

/** Igual, para mostrar en la tienda: si la base falla usa los enlaces iniciales. */
export async function getSocialSettings(): Promise<SocialSettings> {
    try {
        return await requireSocialSettings();
    } catch (error) {
        console.error('[socialSettings]', error);
        return INITIAL_SOCIAL_SETTINGS;
    }
}
