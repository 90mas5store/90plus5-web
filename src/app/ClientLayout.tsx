"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { isCheckoutPage } from "@/lib/navigation/purchaseFlow";
import { registerPath, trackReturns } from "@/lib/navigation/internalHistory";
import type { FooterData } from "@/lib/config/footer";
import WhatsAppButton from "@/components/ui/WhatsAppButton";

const Footer = dynamic(() => import("../components/Footer"), {
    loading: () => <div className="h-64 bg-black" />,
    ssr: true
});

export default function ClientLayout({ children, footer }: { children: React.ReactNode; footer: FooterData }) {
    const pathname = usePathname();
    const isAdmin = pathname?.startsWith('/admin');

    useEffect(() => {
        if (pathname) registerPath(pathname);
    }, [pathname]);

    useEffect(trackReturns, []);

    // En admin: renderizar directamente sin WhatsApp ni Footer
    if (isAdmin) {
        return <>{children}</>;
    }

    return (
        <>
            <WhatsAppButton />
            {children}
            {!isCheckoutPage(pathname) && <Footer data={footer} />}
        </>
    );
}
