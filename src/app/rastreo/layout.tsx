import { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo/buildMetadata'

export const metadata: Metadata = buildMetadata({
    title: "Rastrear pedido",
    description: "Consulta el estado de tu pedido en 90+5 Store. Ingresa tu número de pedido para ver el seguimiento y la guía de envío en Honduras.",
    path: "/rastreo",
})

export default function RastreoLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
