import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { deleteProductPermanentlyAction, setOrderArchivedAction } from '@/app/admin/actions';
import { restoreProductAction } from '@/app/admin/product-actions';
import { usePublishChanges } from '@/hooks/usePublishChanges';
import { clearProductCache } from '@/lib/api';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/lib/utils';

export const TRASH_KINDS = [
    { value: 'orders', label: 'Pedidos' },
    { value: 'products', label: 'Productos' },
    { value: 'teams', label: 'Equipos' },
    { value: 'leagues', label: 'Ligas' },
    { value: 'categories', label: 'Categorías' },
] as const;

export type TrashKind = (typeof TRASH_KINDS)[number]['value'];

export interface TrashItem {
    id: string;
    name: string;
    detail?: string | null;
    image?: string | null;
    at: string;
}

type Trash = Record<TrashKind, TrashItem[]>;
type Row = Record<string, any>;

const EMPTY: Trash = { orders: [], products: [], teams: [], leagues: [], categories: [] };
const COLUMNS: Record<TrashKind, string> = {
    orders: 'id, customer_name, total_amount, archived_at, archived_by',
    products: 'id, name, image_url, deleted_at, teams(name)',
    teams: 'id, name, logo_url, deleted_at',
    leagues: 'id, name, logo_url, deleted_at',
    categories: 'id, name, deleted_at',
};
const DENIED = 'No se pudo. Solo un súper administrador puede hacerlo.';

function toItem(kind: TrashKind, row: Row): TrashItem {
    if (kind === 'orders') {
        return {
            id: row.id,
            name: row.customer_name || 'Sin nombre',
            detail: [`#${row.id.slice(0, 8).toUpperCase()}`, formatCurrency(Number(row.total_amount) || 0), row.archived_by].filter(Boolean).join(' · '),
            at: row.archived_at,
        };
    }
    return { id: row.id, name: row.name, detail: row.teams?.name, image: row.image_url ?? row.logo_url, at: row.deleted_at };
}

/** Lo borrado y los pedidos archivados: se restaura, o se borra para siempre (los pedidos, nunca). */
export function useTrash() {
    const [supabase] = useState(createClient);
    const [trash, setTrash] = useState<Trash>(EMPTY);
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [busy, setBusy] = useState<string | null>(null);
    const publishChanges = usePublishChanges();

    const load = useCallback(async () => {
        setState('loading');
        try {
            const lists = await Promise.all(
                TRASH_KINDS.map(async ({ value }) => {
                    const when = value === 'orders' ? 'archived_at' : 'deleted_at';
                    const { data, error } = await supabase.from(value).select(COLUMNS[value]).not(when, 'is', null).order(when, { ascending: false });
                    if (error) throw error;
                    return [value, (data as Row[]).map((row) => toItem(value, row))];
                })
            );
            setTrash(Object.fromEntries(lists) as Trash);
            setState('ready');
        } catch (error) {
            console.error('No se pudo cargar la papelera:', error);
            setState('failed');
        }
    }, [supabase]);

    useEffect(() => {
        load();
    }, [load]);

    /** Hace el cambio y saca la fila solo si de verdad se hizo. */
    const run = async (kind: TrashKind, id: string, message: string, action: () => Promise<string | null>) => {
        setBusy(id);
        try {
            const problem = await action();
            if (problem) {
                toast.error(problem);
                return;
            }
            toast.success(message);
            setTrash((prev) => ({ ...prev, [kind]: prev[kind].filter((item) => item.id !== id) }));
        } catch {
            toast.error('No se pudo. Revisá tu conexión.');
        } finally {
            setBusy(null);
        }
    };

    const restore = (kind: TrashKind, id: string) =>
        run(kind, id, kind === 'products' ? 'Producto restaurado. Quedó apagado: encendelo cuando esté listo.' : 'Restaurado', async () => {
            if (kind === 'orders') {
                const result = await setOrderArchivedAction(id, false);
                return result.success ? null : result.error || DENIED;
            }
            if (kind === 'products') {
                const result = await restoreProductAction(id);
                return result.success === false ? result.error : null;
            }
            // Sin permiso no hay error: vuelven cero filas
            const { data, error } = await supabase.from(kind).update({ deleted_at: null }).eq('id', id).select('id');
            if (error || !data?.length) return DENIED;
            await publishChanges();
            return null;
        });

    const destroy = (kind: Exclude<TrashKind, 'orders'>, id: string) =>
        run(kind, id, 'Borrado para siempre', async () => {
            if (kind === 'products') {
                const result = await deleteProductPermanentlyAction(id, { fallbackToTrash: false });
                if (!result.success) return result.error || DENIED;
                clearProductCache();
                return null;
            }
            const { data, error } = await supabase.from(kind).delete().eq('id', id).select('id');
            if (error) return 'No se pudo borrar. Puede que un producto todavía lo use.';
            if (!data?.length) return DENIED;
            await publishChanges();
            return null;
        });

    return { trash, state, busy, load, restore, destroy };
}
