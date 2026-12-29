'use client';

import type { OperacionesTab, OperacionesTabItem } from './types';

interface OperacionesTabsProps {
    activeTab: OperacionesTab;
    onTabChange: (tab: OperacionesTab) => void;
}

const TABS: OperacionesTabItem[] = [
    { id: 'orders', label: 'Pedidos' },
    { id: 'camisas', label: 'Camisas' },
    { id: 'clientes', label: 'VIP' },
    { id: 'analiticas', label: 'Analíticas' },
];

export function OperacionesTabs({ activeTab, onTabChange }: OperacionesTabsProps) {
    return (
        <div
            role="tablist"
            aria-label="Secciones de operaciones"
            className="grid grid-cols-4 gap-1 w-full sm:max-w-lg bg-white/[0.04] p-1 rounded-xl sm:rounded-2xl border border-white/[0.06]"
        >
            {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onTabChange(tab.id)}
                        className={`min-h-[44px] text-xs sm:text-sm rounded-lg sm:rounded-xl transition-all active:scale-[0.98] ${
                            isActive
                                ? 'bg-white text-black font-extrabold shadow-xs'
                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                        }`}
                    >
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}
