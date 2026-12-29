'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CONTROL } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import ShowMore from '@/components/admin/ui/ShowMore';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import useToastMessage from '@/hooks/useToastMessage';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';
import type { OrderNoteItem } from './types';

interface OrderNotesProps {
    orderId: string;
    initialNotes: OrderNoteItem[];
    adminEmail: string;
}

export default function OrderNotes({ orderId, initialNotes, adminEmail }: OrderNotesProps) {
    const toast = useToastMessage();
    const [notes, setNotes] = useState(initialNotes);
    const [known, setKnown] = useState(initialNotes);
    const [text, setText] = useState('');
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState<OrderNoteItem | null>(null);
    // Al cambiar un precio o el envío, el pedido se vuelve a leer y trae una nota nueva
    if (known !== initialNotes) {
        setKnown(initialNotes);
        setNotes(initialNotes);
    }

    const add = async () => {
        const note = text.trim();
        if (!note || saving) return;
        setSaving(true);
        const { data, error } = await createClient().from('order_notes').insert({ order_id: orderId, note, admin_email: adminEmail }).select().single();
        setSaving(false);
        if (error || !data) {
            toast.error('No se pudo guardar la nota');
            return;
        }
        setNotes((current) => [data as OrderNoteItem, ...current]);
        setText('');
    };

    const remove = async ({ id }: OrderNoteItem) => {
        const { error } = await createClient().from('order_notes').delete().eq('id', id);
        if (error) toast.error('No se pudo borrar la nota');
        else setNotes((current) => current.filter((note) => note.id !== id));
    };

    return (
        <div>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    void add();
                }}
                className="space-y-2"
            >
                <textarea
                    aria-label="Nota nueva"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Escribí una nota para el equipo"
                    rows={2}
                    className={`${CONTROL} resize-y`}
                />
                <button type="submit" disabled={saving || !text.trim()} className={ADD_BUTTON}>
                    {saving ? 'Guardando…' : 'Guardar nota'}
                </button>
            </form>
            {notes.length > 0 && (
                <div className="mt-3 border-t border-white/[0.06]">
                    <ShowMore items={notes}>
                        {(shown) => (
                            <ul className="divide-y divide-white/[0.06]">
                                {shown.map((note) => (
                                    <li key={note.id} className="flex items-start gap-2 py-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-200">{note.note}</p>
                                            <p className="mt-0.5 break-words text-xs text-neutral-400" suppressHydrationWarning>
                                                {[formatDate(note.created_at), note.admin_email].filter(Boolean).join(' · ')}
                                            </p>
                                        </div>
                                        <IconButton icon={Trash2} label="Borrar nota" danger onClick={() => setDeleting(note)} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </ShowMore>
                </div>
            )}
            {deleting && (
                <ConfirmDialog open title="¿Borrar esta nota?" message={deleting.note} confirmLabel="Borrar" onConfirm={() => void remove(deleting)} onCancel={() => setDeleting(null)} />
            )}
        </div>
    );
}
