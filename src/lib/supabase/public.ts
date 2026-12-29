import { createClient } from '@supabase/supabase-js';

/**
 * Cliente para leer datos públicos de la tienda en el servidor.
 * No usa cookies: así las páginas se pueden guardar en caché y servirse al instante.
 */
export const publicSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
);
