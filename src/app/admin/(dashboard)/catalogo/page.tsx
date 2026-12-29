'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import CatalogoHeader from '@/components/admin/catalogo/CatalogoHeader';
import CatalogoTabs, { CATALOGO_TABS } from '@/components/admin/catalogo/CatalogoTabs';
import { CatalogoTab } from '@/components/admin/catalogo/types';

import TeamsPage from '@/app/admin/(dashboard)/equipos/page';
import LeaguesPage from '@/app/admin/(dashboard)/ligas/page';
import CategoriesPage from '@/app/admin/(dashboard)/categorias/page';
import BrandsPage from '@/app/admin/(dashboard)/marcas/page';
import EstilosPage from '@/app/admin/(dashboard)/estilos/page';
import ProductTextsTab from '@/components/admin/catalogo/ProductTextsTab';
import ProductPhotosTab from '@/components/admin/catalogo/photos/ProductPhotosTab';
import CatalogRankingTab from '@/components/admin/catalogo/CatalogRankingTab';
import SearchAliasesManager from '@/components/admin/catalogo/SearchAliasesManager';

function CatalogoContent() {
    const searchParams = useSearchParams();
    const initialTab = (searchParams.get('tab') as CatalogoTab) || 'equipos';

    const isValidTab = (t: string): t is CatalogoTab => {
        return CATALOGO_TABS.some((tab) => tab.key === t);
    };

    const [activeTab, setActiveTab] = useState<CatalogoTab>(
        isValidTab(initialTab) ? initialTab : 'equipos'
    );

    // Sincroniza la pestaña con ?tab= cuando cambia la URL (sin efecto)
    const queryTab = searchParams.get('tab');
    const [lastQueryTab, setLastQueryTab] = useState(queryTab);
    if (queryTab !== lastQueryTab) {
        setLastQueryTab(queryTab);
        if (queryTab && isValidTab(queryTab)) setActiveTab(queryTab);
    }

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Encabezado Homologado */}
            <CatalogoHeader />

            {/* Control Segmentado Apple 6-en-1 */}
            <CatalogoTabs activeTab={activeTab} onTabChange={setActiveTab} />

            {/* Vista Activa */}
            <div className="min-h-[500px]">
                {activeTab === 'equipos' && <TeamsPage />}
                {activeTab === 'ligas' && <LeaguesPage />}
                {activeTab === 'categorias' && <CategoriesPage />}
                {activeTab === 'marcas' && <BrandsPage />}
                {activeTab === 'estilos' && <EstilosPage />}
                {activeTab === 'busqueda' && <SearchAliasesManager />}
                {activeTab === 'textos' && <ProductTextsTab />}
                {activeTab === 'fotos' && <ProductPhotosTab />}
                {activeTab === 'orden' && <CatalogRankingTab />}
            </div>
        </div>
    );
}

export default function CatalogoHubPage() {
    return (
        <Suspense
            fallback={
                <div className="py-20 flex flex-col items-center justify-center gap-3">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    <span className="text-xs text-neutral-400 font-medium">Cargando Estructura del Catálogo...</span>
                </div>
            }
        >
            <CatalogoContent />
        </Suspense>
    );
}

