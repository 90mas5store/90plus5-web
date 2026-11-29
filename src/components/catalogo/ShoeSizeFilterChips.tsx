'use client';

import { useState, useEffect } from 'react';
import { Footprints } from 'lucide-react';
import { ShoeSizeSystem, convertShoeSizeLabel } from '@/lib/utils/shoeSizes';

const SHOE_UNIT_STORAGE_KEY = '90plus5_shoe_unit';

const STANDARD_CATALOG_SHOE_SIZES = [
    '5',
    '5.5',
    '6',
    '6.5',
    '7',
    '7.5',
    '8',
    '8.5',
    '9',
    '9.5',
    '10',
    '10.5',
    '11',
    '11.5',
    '12',
];

interface ShoeSizeFilterChipsProps {
    selectedSize: string | null | undefined;
    genderFilter?: string | null;
    onSelectSize: (canonicalSize: string | null) => void;
}

export default function ShoeSizeFilterChips({
    selectedSize,
    genderFilter,
    onSelectSize,
}: ShoeSizeFilterChipsProps) {
    const [shoeUnit, setShoeUnit] = useState<ShoeSizeSystem>('US');

    useEffect(() => {
        try {
            const saved = window.localStorage.getItem(SHOE_UNIT_STORAGE_KEY);
            if (saved === 'US' || saved === 'EU') {
                setShoeUnit(saved);
            }
        } catch {
            // Ignore storage errors
        }
    }, []);

    const handleUnitChange = (next: ShoeSizeSystem) => {
        setShoeUnit(next);
        try {
            window.localStorage.setItem(SHOE_UNIT_STORAGE_KEY, next);
        } catch {
            // Ignore storage errors
        }
    };

    const visibleSizes =
        genderFilter === 'woman'
            ? STANDARD_CATALOG_SHOE_SIZES.filter((s) => parseFloat(s) <= 10)
            : STANDARD_CATALOG_SHOE_SIZES;

    return (
        <section
            aria-label="Filtrar por talla de calzado"
            className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-2"
        >
            {/* Fila superior relativa: Título y Switch [ US | EU ] separados del riel para nunca sobreponerse */}
            <div className="relative flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-1.5">
                    <Footprints className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                        Filtrar por talla
                    </span>
                </div>

                <div
                    role="group"
                    aria-label="Unidad de talla"
                    className="relative inline-flex items-center gap-0.5 bg-white/[0.05] p-0.5 rounded-lg border border-white/10 shrink-0"
                >
                    {(['US', 'EU'] as const).map((sys) => {
                        const active = shoeUnit === sys;
                        return (
                            <button
                                key={sys}
                                type="button"
                                onClick={() => handleUnitChange(sys)}
                                className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold transition-all cursor-pointer active:scale-95 ${
                                    active
                                        ? 'bg-white text-black shadow-xs'
                                        : 'text-white/55 hover:text-white'
                                }`}
                            >
                                {sys}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Riel horizontal 100% relativo en flujo normal */}
            <div className="relative flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
                <button
                    type="button"
                    onClick={() => onSelectSize(null)}
                    className={`relative shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 border ${
                        !selectedSize
                            ? 'bg-white text-black border-white shadow-sm'
                            : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-white/70 hover:text-white'
                    }`}
                >
                    Todas
                </button>

                {visibleSizes.map((canonicalUs) => {
                    const isSelected = selectedSize === canonicalUs;
                    const conv = convertShoeSizeLabel(canonicalUs, shoeUnit, genderFilter);

                    return (
                        <button
                            key={canonicalUs}
                            type="button"
                            onClick={() => onSelectSize(isSelected ? null : canonicalUs)}
                            title={`${conv.usLabel} US / ${conv.euLabel} EU`}
                            className={`relative shrink-0 min-w-[46px] px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold tabular-nums transition-all cursor-pointer active:scale-95 border ${
                                isSelected
                                    ? 'bg-primary text-white border-primary shadow-[0_4px_14px_rgba(229,9,20,0.4)]'
                                    : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-white/80 hover:text-white'
                            }`}
                        >
                            {conv.primaryLabel}
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
