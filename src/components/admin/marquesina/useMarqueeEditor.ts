import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { DEFAULT_MARQUEE_SETTINGS, type MarqueeBarSettings, type MarqueeItem } from '@/lib/config/marquee';

const ENDPOINT = '/api/admin/settings/marquee';
const SAVE_ERROR = 'No se pudo guardar la marquesina';

/** Carga, edita y guarda la marquesina. */
export function useMarqueeEditor() {
    const [settings, setSettings] = useState<MarqueeBarSettings | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            const res = await fetch(ENDPOINT);
            if (!res.ok) throw new Error();
            setSettings((await res.json()).settings);
        } catch {
            setFailed(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const update = (patch: Partial<MarqueeBarSettings>) => setSettings((prev) => prev && { ...prev, ...patch });
    const editItems = (edit: (items: MarqueeItem[]) => MarqueeItem[]) =>
        setSettings((prev) => prev && { ...prev, items: edit(prev.items) });

    const save = async () => {
        setSaving(true);
        try {
            const res = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings),
            });
            const result = await res.json().catch(() => null);
            if (!res.ok) throw new Error(result?.error || SAVE_ERROR);
            setSettings(result.settings);
            toast.success('Marquesina guardada');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : SAVE_ERROR);
        } finally {
            setSaving(false);
        }
    };

    return {
        settings,
        failed,
        saving,
        load,
        save,
        update,
        loadRecommended: () => {
            update({ items: DEFAULT_MARQUEE_SETTINGS.items });
            toast('Avisos recomendados listos. Se publican al guardar.');
        },
        addItem: () => editItems((items) => [...items, { id: `item-${Date.now()}`, highlight: '', text: '', href: '', active: true }]),
        updateItem: (id: string, patch: Partial<MarqueeItem>) =>
            editItems((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item))),
        removeItem: (id: string) => editItems((items) => items.filter((item) => item.id !== id)),
        moveItem: (index: number, step: -1 | 1) =>
            editItems((items) => {
                const next = [...items];
                [next[index], next[index + step]] = [next[index + step], next[index]];
                return next;
            }),
    };
}
