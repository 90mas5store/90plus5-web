'use client';

import Link from 'next/link';
import { ExternalLink, LayoutTemplate } from 'lucide-react';
import SocialLinksTab from '@/components/admin/escaparate/SocialLinksTab';
import HelpContactTab from '@/components/admin/help/HelpContactTab';
import HomeStylesScreen from '@/components/admin/home-styles/HomeStylesScreen';
import MarqueeTab from '@/components/admin/marquesina/MarqueeTab';
import BannersScreen from '@/components/admin/special-banners/BannersScreen';
import { SECONDARY } from '@/components/admin/surfaces';
import SeasonScreen from '@/components/admin/temporada/SeasonScreen';
import TorneosScreen from '@/components/admin/torneos/TorneosScreen';
import { STOREFRONT_TABS } from '@/components/admin/nav/pageTabs';
import TabbedPage from '@/components/admin/ui/TabbedPage';
import { withViews } from '@/components/admin/ui/withViews';

const TABS = withViews(STOREFRONT_TABS, {
    special: BannersScreen,
    marquesina: MarqueeTab,
    matchday: TorneosScreen,
    estilos: HomeStylesScreen,
    temporada: SeasonScreen,
    redes: SocialLinksTab,
    ayuda: HelpContactTab,
});

export default function EscaparatePage() {
    return (
        <TabbedPage icon={LayoutTemplate} title="Escaparate" description="Lo que el cliente ve al entrar a la tienda." tabs={TABS}>
            <Link href="/" target="_blank" rel="noopener noreferrer" className={SECONDARY}>
                <ExternalLink aria-hidden className="h-4 w-4" />
                Ver la tienda
            </Link>
        </TabbedPage>
    );
}
