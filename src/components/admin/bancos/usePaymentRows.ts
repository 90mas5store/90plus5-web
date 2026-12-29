import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { BankAccountRecord, CardGateway, PaymentMethodRecord } from './types';

const ENDPOINT = '/api/admin/settings/bancos';

interface Rows {
    method: PaymentMethodRecord;
    bank: BankAccountRecord;
}

const KEYS = {
    method: { list: 'methods', order: 'sort_order', alt: 'code' },
    bank: { list: 'banks', order: 'orden', alt: 'slug' },
} as const;

type Action = 'save' | 'toggle' | 'delete' | 'reorder';

/** Formas de pago o cuentas de banco: se cargan, ordenan, prenden, guardan y borran igual. */
export function usePaymentRows<K extends keyof Rows>(type: K) {
    const { list, order, alt } = KEYS[type];
    const [rows, setRows] = useState<Rows[K][]>([]);
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [cardGateway, setCardGateway] = useState<CardGateway | null>(null);
    const [editing, setEditing] = useState<Rows[K] | null>(null);
    const [removing, setRemoving] = useState<Rows[K] | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await fetch(ENDPOINT);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setRows(data[list]);
            setCardGateway(data.cardGateway);
            setState('ready');
        } catch (error) {
            console.error('No se pudieron cargar los pagos y las cuentas:', error);
            setState('failed');
        }
    }, [list]);

    useEffect(() => {
        load();
    }, [load]);

    /** Avisa solo cuando quedó guardado; si falla, vuelve a mostrar lo que hay en la base. */
    const send = async (action: Action, data: unknown, message: string) => {
        try {
            const res = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type, action, data }),
            });
            if (!res.ok) throw new Error((await res.json().catch(() => null))?.error);
            toast.success(message);
            return true;
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudo guardar. Probá de nuevo.');
            if (action !== 'save') await load();
            return false;
        }
    };

    const keysOf = (row: Rows[K]) => ({ id: row.id, [alt]: (row as unknown as Record<string, unknown>)[alt] });

    const move = (index: number, step: -1 | 1) => {
        const next = [...rows];
        [next[index], next[index + step]] = [next[index + step], next[index]];
        const ordered = next.map((row, position) => ({ ...row, [order]: position + 1 }));
        setRows(ordered);
        send('reorder', ordered.map((row, position) => ({ ...keysOf(row), [order]: position + 1 })), 'Orden guardado');
    };

    const toggle = (row: Rows[K], change: Partial<Rows[K]>, message: string) => {
        const next = { ...row, ...change };
        setRows((prev) => prev.map((item) => (item.id === row.id ? next : item)));
        send('toggle', next, message);
    };

    /** La ventana se cierra solo si guardó: si falla, lo escrito sigue ahí. */
    const save = async (message: string) => {
        if (!editing) return;
        setSaving(true);
        const saved = await send('save', editing, message);
        if (saved) {
            await load();
            setEditing(null);
        }
        setSaving(false);
    };

    const remove = async (message: string) => {
        if (!removing) return;
        const target = removing;
        setEditing(null);
        if (await send('delete', keysOf(target), message)) setRows((prev) => prev.filter((row) => row.id !== target.id));
    };

    const edit = (change: Partial<Rows[K]>) => setEditing((prev) => (prev ? { ...prev, ...change } : prev));

    return { rows, state, cardGateway, editing, setEditing, edit, removing, setRemoving, saving, load, move, toggle, save, remove };
}
