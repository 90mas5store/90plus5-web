'use client';

import Link from 'next/link';
import { Layers, Shirt } from 'lucide-react';
import CatalogRankingTab from '@/components/admin/catalogo/CatalogRankingTab';
import ProductPhotosTab from '@/components/admin/catalogo/photos/ProductPhotosTab';
import ProductTextsTab from '@/components/admin/catalogo/ProductTextsTab';
import SearchAliasesManager from '@/components/admin/catalogo/SearchAliasesManager';
import CategoriesScreen from '@/components/admin/categorias/CategoriesScreen';
import TeamsScreen from '@/components/admin/equipos/TeamsScreen';
import StylesScreen from '@/components/admin/estilos/StylesScreen';
import LeaguesScreen from '@/components/admin/ligas/LeaguesScreen';
import BrandsScreen from '@/components/admin/marcas/BrandsScreen';
import { SECONDARY } from '@/components/admin/surfaces';
import { CATALOG_TABS } from '@/components/admin/nav/pageTabs';
import TabbedPage from '@/components/admin/ui/TabbedPage';
import { withViews } from '@/components/admin/ui/withViews';
import { ADMIN_ROUTES } from '@/lib/config/routes';

const TABS = withViews(CATALOG_TABS, {
    equipos: TeamsScreen,
    ligas: LeaguesScreen,
    categorias: CategoriesScreen,
    marcas: BrandsScreen,
    estilos: StylesScreen,
    busqueda: SearchAliasesManager,
    textos: ProductTextsTab,
    fotos: ProductPhotosTab,
    orden: CatalogRankingTab,
});

export default function CatalogoPage() {
    return (
        <TabbedPage icon={Layers} title="Catálogo" description="Cómo se ordena y se describe lo que vendés." tabs={TABS}>
            <Link href={ADMIN_ROUTES.products} className={SECONDARY}>
                <Shirt aria-hidden className="h-4 w-4" />
                Ver productos
            </Link>
        </TabbedPage>
    );
}
