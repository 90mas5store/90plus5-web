import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';
import UnsubscribeClient from './UnsubscribeClient';

export const metadata: Metadata = {
    title: `Preferencias de correo | ${SITE_CONFIG.name}`,
    robots: { index: false, follow: false },
};

export default async function DesuscribirPage({
    searchParams,
}: {
    searchParams: Promise<{ email?: string; token?: string; c?: string }>;
}) {
    const { email, token, c } = await searchParams;
    return (
        <main className="min-h-[80vh] bg-[#07080a] text-white flex items-center justify-center px-4 py-16">
            <UnsubscribeClient
                email={email || ''}
                token={token || ''}
                campaignId={c || ''}
            />
        </main>
    );
}
