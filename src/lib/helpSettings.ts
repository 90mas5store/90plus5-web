import type { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { getOrderPolicy } from '@/lib/orderPolicySettings';
import { getPublicPaymentInfo } from '@/lib/config/banks.server';
import {
    HELP_CENTER_KEY,
    INITIAL_HELP_CENTER,
    helpCenterSchema,
    resolveHelpTopics,
    type HelpCenter,
    type HelpTopic,
} from '@/lib/config/helpCenter';
import {
    INITIAL_STORE_IDENTITY,
    STORE_IDENTITY_KEY,
    storeIdentitySchema,
    type StoreIdentity,
} from '@/lib/config/storeIdentity';

async function readSetting<S extends z.ZodType>(key: string, schema: S, initial: z.output<S>): Promise<z.output<S>> {
    const { data, error } = await createAdminClient()
        .from('store_settings')
        .select('value')
        .eq('key', key)
        .maybeSingle();
    if (error) throw new Error(`No se pudo leer ${key}: ${error.message}`);
    return data?.value ? schema.parse(data.value) : initial;
}

/** Lo guardado en el admin. Lanzan un error si no se puede leer. */
export const requireHelpCenter = (): Promise<HelpCenter> =>
    readSetting(HELP_CENTER_KEY, helpCenterSchema, INITIAL_HELP_CENTER);
export const requireStoreIdentity = (): Promise<StoreIdentity> =>
    readSetting(STORE_IDENTITY_KEY, storeIdentitySchema, INITIAL_STORE_IDENTITY);

/** Temas de ayuda listos para mostrar. Si la base falla usa los textos iniciales. */
export async function getHelpTopics(): Promise<HelpTopic[]> {
    const [center, policy, payment] = await Promise.all([
        requireHelpCenter().catch((error) => {
            console.error('[helpCenter]', error);
            return INITIAL_HELP_CENTER;
        }),
        getOrderPolicy(),
        getPublicPaymentInfo(),
    ]);
    return resolveHelpTopics(center, { policy, payment });
}

/** Horario y datos legales, para mostrar. */
export async function getStoreIdentity(): Promise<StoreIdentity> {
    try {
        return await requireStoreIdentity();
    } catch (error) {
        console.error('[storeIdentity]', error);
        return INITIAL_STORE_IDENTITY;
    }
}
