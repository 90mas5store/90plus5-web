import Image from "next/image";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config/site";

/** Encabezado del pago: solo la marca. Sin menú, buscador ni partidos que saquen al cliente. */
export default function CheckoutHeader({ headerRef }: { headerRef: React.Ref<HTMLElement> }) {
    return (
        <header ref={headerRef} className="fixed top-0 left-0 w-full z-50 bg-[#0b0c10] border-b border-white/[0.08]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
                <Link href="/" aria-label={`${SITE_CONFIG.name}, ir al inicio`} className="flex items-center gap-2">
                    <Image src="/logo.svg" alt="" width={36} height={36} priority />
                    <span className="text-white text-lg font-extrabold tracking-tight">{SITE_CONFIG.nameShort}</span>
                </Link>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    Compra segura
                </span>
            </div>
        </header>
    );
}
