'use client';

import { useState, useCallback } from 'react';
import { AdminVariant, AdminSize, CatalogItem } from '@/types/adminProduct';

export function useProductVariantsManager(filteredSizes: AdminSize[]) {
    const [variants, setVariants] = useState<AdminVariant[]>([]);
    const [variantToDelete, setVariantToDelete] = useState<string | null>(null);

    const addVariant = () => {
        const newVariant: AdminVariant = {
            tempId: `new_${Date.now()}`,
            version: 'Player',
            price: 1400,
            cost: 0,
            active: true,
            original_price: 0,
            active_original_price: false,
            sizeIds: new Set(filteredSizes.map((s) => s.id)),
        };
        setVariants((prev) => [...prev, newVariant]);
    };

    const updateVariant = (tempId: string, field: keyof AdminVariant, value: unknown) => {
        setVariants((prev) =>
            prev.map((v) => (v.tempId === tempId ? { ...v, [field]: value } : v))
        );
    };

    const removeVariant = (tempId: string) => {
        setVariants((prev) => prev.filter((v) => v.tempId !== tempId));
        setVariantToDelete(null);
    };

    const toggleVariantSize = (tempId: string, sizeId: string) => {
        setVariants((prev) =>
            prev.map((v) => {
                if (v.tempId !== tempId) return v;
                const nextSizes = new Set(v.sizeIds);
                if (nextSizes.has(sizeId)) nextSizes.delete(sizeId);
                else nextSizes.add(sizeId);
                return { ...v, sizeIds: nextSizes };
            })
        );
    };

    // ⚡ Presets de 1-Clic para Acelerar la Creación de Productos
    const applyAdultPreset = () => {
        const allSizeIds = new Set(filteredSizes.map((s) => s.id));
        const fanVariant: AdminVariant = {
            tempId: `preset_fan_${Date.now()}`,
            version: 'Fan',
            price: 1200,
            cost: 0,
            active: true,
            original_price: 0,
            active_original_price: false,
            sizeIds: allSizeIds,
        };
        const playerVariant: AdminVariant = {
            tempId: `preset_player_${Date.now() + 1}`,
            version: 'Player',
            price: 1500,
            cost: 0,
            active: true,
            original_price: 0,
            active_original_price: false,
            sizeIds: allSizeIds,
        };
        setVariants([fanVariant, playerVariant]);
    };

    const applySinglePreset = (version: string, defaultPrice = 1200) => {
        const allSizeIds = new Set(filteredSizes.map((s) => s.id));
        setVariants([
            {
                tempId: `preset_${version.toLowerCase()}_${Date.now()}`,
                version,
                price: defaultPrice,
                cost: 0,
                active: true,
                original_price: 0,
                active_original_price: false,
                sizeIds: allSizeIds,
            },
        ]);
    };

    const applyShoePreset = useCallback(
        (
            allSizesPool: AdminSize[],
            categories: CatalogItem[] = [],
            gender = '',
            defaultPrice = 2200
        ) => {
            const targetLabels =
                gender === 'woman'
                    ? new Set(['5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5'])
                    : new Set(['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12']);

            const matchedIds = new Set<string>();
            for (const s of allSizesPool) {
                if (s.active === false) continue;
                const raw = s.label.trim().toUpperCase();
                if (targetLabels.has(raw)) {
                    matchedIds.add(s.id);
                    continue;
                }
                const cat = categories.find((c) => c.id === s.category_id);
                const isShoeCat = /tenis|calzado|zapato/i.test(cat?.name || '');
                if (isShoeCat && gender === 'kid' && s.gender === 'kid') {
                    matchedIds.add(s.id);
                }
            }

            setVariants((prev) => {
                const currentPrice = prev.length === 1 && prev[0].price > 0 ? prev[0].price : defaultPrice;
                const currentCost = prev.length === 1 ? prev[0].cost : 0;
                return [
                    {
                        id: prev.length === 1 ? prev[0].id : undefined,
                        tempId: prev.length === 1 ? prev[0].tempId : `preset_shoe_${Date.now()}`,
                        version: 'Estandar',
                        price: currentPrice,
                        cost: currentCost,
                        active: true,
                        original_price: prev.length === 1 ? prev[0].original_price : 0,
                        active_original_price:
                            prev.length === 1 ? prev[0].active_original_price : false,
                        sizeIds: matchedIds,
                    },
                ];
            });
        },
        []
    );

    return {
        variants,
        setVariants,
        addVariant,
        updateVariant,
        removeVariant,
        toggleVariantSize,
        applyAdultPreset,
        applySinglePreset,
        applyShoePreset,
        variantToDelete,
        setVariantToDelete,
    };
}
