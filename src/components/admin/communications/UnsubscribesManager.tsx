'use client';

import { useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import type { UnsubscribeRow } from '@/lib/communications/types';

interface UnsubscribesManagerProps {
    unsubscribes: UnsubscribeRow[];
    loading: boolean;
    onReactivated: () => void;
}

export default function UnsubscribesManager({
    unsubscribes,
    loading,
    onReactivated,
}: UnsubscribesManagerProps) {
    const [reactivatingEmail, setReactivatingEmail] = useState<string | null>(null);

    const handleReactivate = async (email: string) => {
        setReactivatingEmail(email);
        try {
            const res = await fetch('/api/admin/communications/unsubscribes', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'No se pudo reactivar');
            toast.success(`${email} volvió a recibir promociones`);
            onReactivated();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Error al reactivar');
        } finally {
            setReactivatingEmail(null);
        }
    };

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.06] mb-2">
                <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                        Bajas de Promociones
                    </h2>
                    <p className="text-xs text-neutral-400 mt-0.5">
                        Estos correos se omiten automáticamente en campañas promocionales. Sí reciben avisos de pedidos activos.
                    </p>
                </div>
            </div>

            {loading ? (
                <p className="text-xs text-neutral-500 py-10 text-center">Cargando bajas...</p>
            ) : unsubscribes.length === 0 ? (
                <p className="text-xs text-neutral-500 py-10 text-center">
                    Ningún cliente se ha dado de baja de promociones.
                </p>
            ) : (
                <div className="divide-y divide-white/[0.06]">
                    {unsubscribes.map((row) => (
                        <div
                            key={row.email}
                            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                            <div className="min-w-0">
                                <p className="font-mono font-bold text-white truncate">{row.email}</p>
                                <p className="text-[11px] text-neutral-400 mt-0.5">
                                    Baja el{' '}
                                    {new Date(row.unsubscribed_at).toLocaleDateString('es-HN', {
                                        dateStyle: 'medium',
                                    })}
                                    {row.reason ? ` · Motivo: ${row.reason}` : ''}
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={reactivatingEmail === row.email}
                                onClick={() => handleReactivate(row.email)}
                                className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/10 text-xs font-semibold text-neutral-300 hover:text-white transition-all cursor-pointer disabled:opacity-50 shrink-0"
                            >
                                {reactivatingEmail === row.email ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <RotateCcw className="w-3.5 h-3.5" />
                                )}
                                <span>Reactivar</span>
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
