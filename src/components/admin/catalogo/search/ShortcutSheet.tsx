'use client';

import { useState } from 'react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import type { QuickSearchChipConfig } from '@/lib/search/searchSettingsTypes';

interface ShortcutSheetProps {
    shortcut: QuickSearchChipConfig | null;
    saving: boolean;
    onSave: (shortcut: QuickSearchChipConfig) => void;
    onDelete: (id: string) => void;
    onClose: () => void;
}

const searchHref = (query: string) => `/catalogo?${new URLSearchParams({ query })}`;

export default function ShortcutSheet({ shortcut, saving, onSave, onDelete, onClose }: ShortcutSheetProps) {
    const [form, setForm] = useState(shortcut ?? { id: '', label: '', query: '', href: '', active: true });
    const set = (patch: Partial<QuickSearchChipConfig>) => setForm((current) => ({ ...current, ...patch }));
    const label = form.label.trim();
    const query = form.query.trim();
    const href = form.href.trim();
    // El enlace que se armó solo sigue a la búsqueda
    const automatic = !href.startsWith('/') || href === searchHref(shortcut?.query ?? '');

    return (
        <FormSheet
            title={shortcut ? 'Editar atajo' : 'Nuevo atajo'}
            submitLabel="Guardar"
            saving={saving}
            disabled={!label || !query}
            onSubmit={() => onSave({ ...form, id: form.id || crypto.randomUUID(), label, query, href: automatic ? searchHref(query) : href })}
            onClose={onClose}
            secondary={
                shortcut && (
                    <button type="button" onClick={() => onDelete(shortcut.id)} disabled={saving} className={`${TEXT_BUTTON} px-3`}>
                        Borrar
                    </button>
                )
            }
        >
            <Field label="Nombre">
                {(id) => <input id={id} type="text" value={form.label} onChange={(event) => set({ label: event.target.value })} placeholder="Ej: Manga larga" className={CONTROL} />}
            </Field>
            <Field label="Qué busca">
                {(id) => <input id={id} type="text" value={form.query} onChange={(event) => set({ query: event.target.value })} placeholder="manga larga" className={CONTROL} />}
            </Field>
            <Field label="Enlace (opcional)" hint="Vacío abre el catálogo con esa búsqueda.">
                {(id) => <input id={id} type="text" value={form.href} onChange={(event) => set({ href: event.target.value })} placeholder="/categorias/retro" autoCapitalize="none" className={CONTROL} />}
            </Field>
            <Switch label="Visible en la tienda" checked={form.active} onChange={(active) => set({ active })} />
        </FormSheet>
    );
}
