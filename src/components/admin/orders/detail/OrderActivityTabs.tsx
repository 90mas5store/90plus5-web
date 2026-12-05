'use client';

import { useState, useRef, useEffect } from 'react';
import { Plus, Loader2, Trash2, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import useToastMessage from '@/hooks/useToastMessage';
import OrderStatusBadge from '@/components/admin/OrderStatusBadge';
import { OrderNoteItem, OrderStatusHistoryItem } from './types';

export interface OrderActivityTabsProps {
    orderId: string;
    initialNotes: OrderNoteItem[];
    statusHistory: OrderStatusHistoryItem[];
    adminEmail: string;
}

export default function OrderActivityTabs({
    orderId,
    initialNotes,
    statusHistory,
    adminEmail,
}: OrderActivityTabsProps) {
    const supabaseRef = useRef(createClient());
    const supabase = supabaseRef.current;
    const toast = useToastMessage();

    const [activeTab, setActiveTab] = useState<'notes' | 'history'>('notes');
    const [notes, setNotes] = useState<OrderNoteItem[]>(initialNotes);
    const [newNote, setNewNote] = useState('');
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    useEffect(() => {
        setNotes(initialNotes);
    }, [initialNotes]);

    const handleAddNote = async () => {
        if (!newNote.trim()) return;
        setSaving(true);
        try {
            const { data, error } = await supabase
                .from('order_notes')
                .insert({ order_id: orderId, note: newNote.trim(), admin_email: adminEmail })
                .select()
                .single();
            if (error) throw error;
            setNotes((prev) => [data, ...prev]);
            setNewNote('');
            toast.success('Nota guardada');
        } catch (err: unknown) {
            toast.error(`Error: ${(err as Error).message}`);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteNote = async (id: string) => {
        setDeletingId(id);
        try {
            const { error } = await supabase.from('order_notes').delete().eq('id', id);
            if (error) throw error;
            setNotes((prev) => prev.filter((n) => n.id !== id));
        } catch (err: unknown) {
            toast.error(`Error: ${(err as Error).message}`);
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-5 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-4">
            {/* Subheader + Control Segmentado Homologado sin píldoras anidadas */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06]">
                <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                    Actividad
                </h2>

                <div
                    role="tablist"
                    className="inline-flex items-center gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06] self-start sm:self-auto"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'notes'}
                        onClick={() => setActiveTab('notes')}
                        className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                            activeTab === 'notes'
                                ? 'bg-white text-black font-extrabold shadow-xs active:scale-[0.98]'
                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                        }`}
                    >
                        Notas ({notes.length})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'history'}
                        onClick={() => setActiveTab('history')}
                        className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                            activeTab === 'history'
                                ? 'bg-white text-black font-extrabold shadow-xs active:scale-[0.98]'
                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                        }`}
                    >
                        Historial ({statusHistory.length})
                    </button>
                </div>
            </div>

            {activeTab === 'notes' ? (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-2">
                        <textarea
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && e.ctrlKey) handleAddNote();
                            }}
                            placeholder="Agregar nota interna... (Ctrl+Enter para guardar)"
                            rows={2}
                            className="flex-1 bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all resize-none"
                        />
                        <button
                            type="button"
                            onClick={handleAddNote}
                            disabled={saving || !newNote.trim()}
                            className="w-full sm:w-auto sm:self-end bg-white/[0.08] hover:bg-white/[0.16] active:scale-[0.98] text-white font-bold rounded-xl px-4 py-2.5 text-xs sm:text-sm transition-all disabled:opacity-35 flex items-center justify-center gap-1.5 shrink-0"
                        >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                            <span>Guardar</span>
                        </button>
                    </div>

                    {notes.length === 0 ? (
                        <p className="text-xs text-neutral-500 italic text-center py-5">
                            Sin notas internas todavía.
                        </p>
                    ) : (
                        <div className="divide-y divide-white/[0.06] max-h-80 overflow-y-auto pr-1">
                            {notes.map((note) => (
                                <div key={note.id} className="group flex gap-3 py-3 first:pt-1 last:pb-0">
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs sm:text-sm text-neutral-200 whitespace-pre-wrap break-words leading-relaxed">
                                            {note.note}
                                        </p>
                                        <p className="text-[10px] text-neutral-500 mt-1 font-mono">
                                            {note.admin_email} ·{' '}
                                            {new Date(note.created_at).toLocaleString('es-HN', {
                                                dateStyle: 'short',
                                                timeStyle: 'short',
                                            })}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteNote(note.id)}
                                        disabled={deletingId === note.id}
                                        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 text-neutral-500 hover:text-rose-400 rounded-lg transition-all self-start shrink-0"
                                        title="Eliminar nota"
                                    >
                                        {deletingId === note.id ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <Trash2 className="w-3.5 h-3.5" />
                                        )}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <div>
                    {statusHistory.length === 0 ? (
                        <p className="text-xs text-neutral-500 italic text-center py-5">
                            Sin movimientos de estado registrados aún.
                        </p>
                    ) : (
                        <div className="divide-y divide-white/[0.06] max-h-80 overflow-y-auto pr-1">
                            {statusHistory.map((h) => (
                                <div
                                    key={h.id}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-1 last:pb-0"
                                >
                                    <div className="flex items-center gap-2 flex-wrap">
                                        {h.old_status && (
                                            <>
                                                <OrderStatusBadge status={h.old_status} />
                                                <ArrowRight className="w-3 h-3 text-neutral-600 shrink-0" />
                                            </>
                                        )}
                                        <OrderStatusBadge status={h.new_status} />
                                    </div>
                                    <span className="text-[11px] font-mono text-neutral-500 shrink-0">
                                        {new Date(h.created_at).toLocaleString('es-HN', {
                                            dateStyle: 'short',
                                            timeStyle: 'short',
                                        })}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
