import { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo/buildMetadata'

export const metadata: Metadata = buildMetadata({
    title: "Rastrear pedido",
    description: "Mirá en qué va tu pedido de 90+5 Store: escribí tu código y te mostramos la etapa, los pagos y la fecha de cada paso.",
    path: "/rastreo",
})

export default function RastreoLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
