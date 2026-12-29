import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminSidebar from '@/components/admin/AdminSidebar'
import AdminBottomNav from '@/components/admin/AdminBottomNav'
import AdminMobileHeader from '@/components/admin/AdminMobileHeader'
import AdminCommandPalette from '@/components/admin/command/AdminCommandPalette'
import TwoFactorNotice from '@/components/admin/security/TwoFactorNotice'
import { ADMIN_SCROLL_ID } from '@/lib/config/adminLayout'
import { hasSecondFactor } from '@/lib/auth/mfa'
import { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Admin Panel',
    robots: { index: false, follow: false },
}

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const supabase = await createClient()

    // 🔐 Usamos getUser() en lugar de getSession() por seguridad
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
        redirect('/admin/login')
    }

    // 🛡️ SEGURIDAD EXTRA: Verificar Whitelist
    const { data: isAdmin } = await supabase.rpc('is_admin')

    if (!isAdmin) {
        redirect('/')
    }

    return (
        <div className="h-dvh overflow-hidden bg-black text-white flex">
            {/* Spacer que ocupa el ancho del sidebar en el flujo flex (el sidebar en sí es fixed) */}
            <div className="hidden md:block md:w-72 flex-shrink-0" />

            {/* 🟢 SIDEBAR — solo desktop (md+) */}
            <AdminSidebar userEmail={user.email} />

            {/* 🟢 MAIN CONTENT */}
            <main className="flex-1 min-w-0 relative flex flex-col overflow-hidden bg-[#050505]">
                {/* Header táctil con buscador solo en móvil */}
                <AdminMobileHeader userEmail={user.email} />

                {/* Contenido scrollable */}
                <div id={ADMIN_SCROLL_ID} className="flex-1 overflow-y-auto p-3 pb-24 md:p-8 md:pb-8 w-full">
                    {!hasSecondFactor(user) && <TwoFactorNotice />}
                    {children}
                </div>
            </main>

            {/* 🟢 BOTTOM NAV — solo móvil (<md) */}
            <AdminBottomNav userEmail={user.email} />

            {/* ⚡ PALETA DE COMANDOS GLOBAL (Cmd+K / Buscador Universal) */}
            <AdminCommandPalette />
        </div>
    )
}
