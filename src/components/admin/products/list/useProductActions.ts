'use client';

import { useState } from 'react';
import { setProductTrending } from '@/app/admin/actions';
import { saveErrorMessage } from '@/lib/admin/saveError';
import { setProductVisibleAction, trashProductAction } from '@/app/admin/product-actions';
import { duplicateProduct } from '@/components/admin/products/productAdminService';
import useToastMessage from '@/hooks/useToastMessage';
import { clearProductCache } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';
import type { CatalogProduct } from '@/lib/products/editor/catalogList';

interface UseProductActionsOptions {
    patch: (id: string, change: Partial<CatalogProduct> | null) => void;
    reload: () => void;
}

const HOUR_MS = 60 * 60 * 1000;

/** Lo que se puede hacer con un producto sin abrirlo. La lista cambia solo cuando ya quedó guardado. */
export function useProductActions({ patch, reload }: UseProductActionsOptions) {
    const toast = useToastMessage();
    const [busy, setBusy] = useState(false);

    const run = async (change: () => Promise<string>) => {
        if (busy) return;
        setBusy(true);
        try {
            const message = await change();
            clearProductCache();
            toast.success(message);
        } catch (error) {
            toast.error(saveErrorMessage(error));
        } finally {
            setBusy(false);
        }
    };

    return {
        busy,
        setVisible: (id: string, active: boolean) =>
            run(async () => {
                const result = await setProductVisibleAction(id, active);
                if (result.success === false) throw new Error(result.error);
                patch(id, { active });
                return active ? 'Ya se ve en la tienda' : 'Ya no se ve en la tienda';
            }),
        setLive: (id: string, hours: number | null) =>
            run(async () => {
                const result = await setProductTrending(id, hours);
                if (!result.success) throw new Error(result.error);
                patch(id, { trendingUntil: hours ? new Date(Date.now() + hours * HOUR_MS).toISOString() : null });
                return hours ? `En vivo por ${hours} horas` : 'Ya no está en vivo';
            }),
        duplicate: (id: string) =>
            run(async () => {
                await duplicateProduct(createClient(), id);
                reload();
                return 'Copia lista. Está oculta hasta que la actives';
            }),
        trash: (id: string) =>
            run(async () => {
                const result = await trashProductAction(id);
                if (result.success === false) throw new Error(result.error);
                patch(id, null);
                return 'Está en la Papelera';
            }),
    };
}
