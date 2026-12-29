import type { Metadata } from 'next'

export const metadata: Metadata = {
    robots: { index: false, follow: false },
}

export default function AdminRootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    // Marca para las reglas de globals.css que solo aplican al panel
    return <div data-admin className="contents">{children}</div>
}
