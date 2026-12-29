import { NextResponse } from 'next/server';
import { saveErrorMessage } from '@/lib/admin/saveError';
import type { User } from '@supabase/supabase-js';
import { getAdminUser } from '@/lib/auth/getAdminUser';
import { sendStoreEmail } from '@/lib/communications/sendStoreEmail';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { SITE_CONFIG, SITE_URL } from '@/lib/config/site';
import { adminInviteSchema } from '@/lib/validations';

type AdminClient = ReturnType<typeof createAdminClient>;

const USERS_PER_PAGE = 1000;

/** Supabase no busca usuarios por correo: se recorren las páginas. */
async function findUserByEmail(db: AdminClient, email: string) {
    for (let page = 1; ; page++) {
        const { data, error } = await db.auth.admin.listUsers({ page, perPage: USERS_PER_PAGE });
        if (error) throw error;
        const users: User[] = data.users;
        const found = users.find((user) => user.email?.toLowerCase() === email);
        if (found || users.length < USERS_PER_PAGE) return found;
    }
}

export async function POST(request: Request) {
    try {
        // 🛡️ RATE LIMITING — máximo 5 invitaciones por IP cada 10 minutos
        const ip = getClientIp(request);
        const { allowed, retryAfterMs } = await checkRateLimit(`admin-invite:${ip}`, 5, 10 * 60_000);
        if (!allowed) {
            return NextResponse.json(
                { error: 'Demasiadas solicitudes. Probá más tarde.' },
                { status: 429, headers: { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) } }
            );
        }

        // 🔐 VERIFICAR AUTENTICACIÓN — Solo admins autenticados pueden crear admins
        const user = await getAdminUser();
        if (!user) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
        }

        // 🔐 Verificar que el usuario está en la whitelist de admins Y tiene rol super_admin
        const supabaseAdminCheck = createAdminClient();
        const { data: adminRecord } = await supabaseAdminCheck
            .from('admin_whitelist')
            .select('id, role')
            .eq('id', user.id)
            .single();

        if (!adminRecord) {
            return NextResponse.json({ error: 'Acceso denegado: no eres administrador' }, { status: 403 });
        }

        // 🛡️ C2 FIX: Solo super_admin puede invitar nuevos administradores
        if (adminRecord.role !== 'super_admin') {
            console.warn(`🚫 Admin ${user.id} (${user.email}) intentó invitar sin ser super_admin (role: ${adminRecord.role})`);
            return NextResponse.json(
                { error: 'Solo un Super Admin puede invitar nuevos administradores.' },
                { status: 403 }
            );
        }

        const rawBody = await request.json().catch(() => null);
        const parseResult = adminInviteSchema.safeParse(rawBody);
        if (!parseResult.success) {
            const msg = parseResult.error.issues.map(i => i.message).join(' | ');
            return NextResponse.json({ error: msg }, { status: 400 });
        }

        const { email, password, role } = parseResult.data;
        const assignedRole = role === 'super_admin' ? 'super_admin' : 'admin';

        // 1. Crear cliente con permisos de SUPER ADMIN (Service Role)
        const supabaseAdmin = createAdminClient();

        // No logear email — PII

        // 2. Buscar si el usuario ya existe en Supabase Auth
        const existingUser = await findUserByEmail(supabaseAdmin, email);
        let userId = existingUser?.id;
        let accessLink: string | null = null;

        const { data: existingAdmin } = userId
            ? await supabaseAdmin.from('admin_whitelist').select('id').eq('id', userId).maybeSingle()
            : { data: null };

        // 3. Crear la cuenta con contraseña o, sin ella, preparar un enlace para que la elija
        if (!userId && password) {
            const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
                user_metadata: { full_name: 'Admin User' },
            });
            if (createError) throw createError;
            userId = created.user.id;
        } else if (existingUser && password && !existingUser.email_confirmed_at) {
            // Invitación anterior sin aceptar: esta contraseña la reemplaza
            const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existingUser.id, { password, email_confirm: true });
            if (updateError) throw updateError;
        } else if (!password && !(existingAdmin && existingUser?.last_sign_in_at)) {
            // Quien ya entró alguna vez y ya es admin solo cambia de rol: no necesita enlace
            const type = existingUser?.email_confirmed_at ? 'recovery' : 'invite';
            const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type, email });
            if (linkError) throw linkError;
            userId = link.user.id;
            accessLink = `${SITE_URL}${ADMIN_ROUTES.invitation}?${new URLSearchParams({ token_hash: link.properties.hashed_token, type })}`;
        }

        // 4. Darle acceso (o cambiarle el rol) antes de enviar el enlace
        const { error: accessError } = existingAdmin
            ? await supabaseAdmin.from('admin_whitelist').update({ role: assignedRole }).eq('id', userId)
            : await supabaseAdmin.from('admin_whitelist').insert([{ id: userId, email, role: assignedRole }]);
        if (accessError) throw accessError;

        if (!accessLink) {
            const keepsPassword = password && existingUser?.email_confirmed_at;
            return NextResponse.json({
                success: true,
                message: `${existingAdmin ? 'Rol actualizado' : 'Administrador agregado'}${keepsPassword ? '. La cuenta ya existía: conserva su contraseña' : ''}`,
            });
        }

        try {
            await sendStoreEmail({
                to: email,
                unsubscribable: false,
                subject: `Tu acceso al panel de ${SITE_CONFIG.name}`,
                heading: 'Te dieron acceso al panel',
                body: 'Abrí el enlace para elegir tu contraseña y entrar. Sirve una sola vez y vence pronto: si ya no funciona, pedí otra invitación.\n\nSi no esperabas este correo, ignoralo.',
                ctaLabel: 'Elegir mi contraseña',
                ctaUrl: accessLink,
                footerNote: 'Recibís este correo porque un administrador de la tienda te dio acceso.',
            });
        } catch (mailError) {
            console.error('Invitación sin enviar:', mailError);
            return NextResponse.json(
                { error: 'La cuenta quedó con acceso, pero no se pudo enviar el correo. Volvé a invitarla para reenviarlo.' },
                { status: 502 }
            );
        }
        return NextResponse.json({ success: true, message: 'Invitación enviada' });

    } catch (error: unknown) {
        console.error('❌ Error en Invite API:', error);
        const errorMessage = saveErrorMessage(error, 'No se pudo dar acceso. Probá de nuevo.');
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}
