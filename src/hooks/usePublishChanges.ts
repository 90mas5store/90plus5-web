import { useCallback } from 'react';
import { refreshStoreAction } from '@/app/admin/actions';
import useToastMessage from '@/hooks/useToastMessage';
import { clearProductCache } from '@/lib/api';

/** Lo que llama el admin después de guardar algo que el cliente ve: la tienda lo muestra en la próxima visita. */
export function usePublishChanges() {
    const { error } = useToastMessage();
    return useCallback(async () => {
        clearProductCache();
        try {
            const result = await refreshStoreAction();
            if (!result.success) throw new Error(result.error);
        } catch {
            error('Se guardó, pero la tienda puede tardar hasta una hora en mostrarlo');
        }
    }, [error]);
}
