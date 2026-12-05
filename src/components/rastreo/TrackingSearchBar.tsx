"use client";

import { useState } from "react";
import { Search, ArrowRight, Loader2, X, Clipboard, Sparkles } from "lucide-react";
import { m as motion, useReducedMotion } from "@/lib/motion";

interface TrackingSearchBarProps {
    orderId: string;
    setOrderId: (id: string) => void;
    onSearch: (id: string) => void;
    loading: boolean;
}

export default function TrackingSearchBar({
    orderId,
    setOrderId,
    onSearch,
    loading,
}: TrackingSearchBarProps) {
    const prefersReducedMotion = useReducedMotion();
    const [pasting, setPasting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (orderId.trim()) {
            onSearch(orderId.trim());
        }
    };

    const handlePaste = async () => {
        try {
            setPasting(true);
            const text = await navigator.clipboard.readText();
            if (text) {
                const clean = text.trim();
                setOrderId(clean);
                onSearch(clean);
            }
        } catch {
            // Fallback silencioso si el navegador bloquea permisos del portapapeles
        } finally {
            setPasting(false);
        }
    };

    const handleClear = () => {
        setOrderId("");
    };

    return (
        <div className="w-full max-w-2xl mx-auto">
            <form onSubmit={handleSubmit} className="relative group">
                {/* Glow ambiental reactivo al foco */}
                <div className="absolute -inset-1 bg-gradient-to-r from-primary/25 via-red-500/15 to-primary/25 rounded-3xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 pointer-events-none" />

                <div className="relative flex items-center bg-[#0a0c10]/90 hover:bg-[#0c0e14] focus-within:!bg-[#0c0e14] border border-white/[0.1] focus-within:border-primary/70 rounded-2xl md:rounded-3xl p-1.5 md:p-2 transition-all duration-200 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                    {/* Icono de búsqueda */}
                    <div className="pl-2.5 sm:pl-3.5 pr-2 text-white/40 group-focus-within:text-primary transition-colors flex items-center shrink-0">
                        <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>

                    {/* Input: text-base (16px) en móvil evita auto-zoom de iOS Safari */}
                    <input
                        type="text"
                        inputMode="text"
                        enterKeyHint="search"
                        placeholder="Código de pedido (ej: A0EEBC99)"
                        value={orderId}
                        onChange={(e) => setOrderId(e.target.value)}
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck="false"
                        className="w-full min-w-0 bg-transparent text-white placeholder:text-white/35 text-base font-mono tracking-wide focus:outline-none py-2.5 sm:py-3 pr-1.5"
                        aria-label="Código o ID de pedido"
                    />

                    {/* Botón Limpiar */}
                    {orderId && !loading && (
                        <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Borrar texto"
                            className="p-2 text-white/45 hover:text-white rounded-xl hover:bg-white/10 active:scale-95 transition-all mr-1 shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}

                    {/* Botón Pegar — visible también en móvil (clave al copiar desde WhatsApp/correo) */}
                    {!orderId && !loading && (
                        <button
                            type="button"
                            onClick={handlePaste}
                            aria-label="Pegar código del portapapeles"
                            title="Pegar del portapapeles"
                            className="inline-flex items-center gap-1 px-2.5 py-2 mr-1.5 rounded-xl text-[11px] font-bold text-white/75 hover:text-white bg-white/[0.06] hover:bg-white/12 border border-white/[0.08] transition-all shrink-0 active:scale-95"
                        >
                            <Clipboard className="w-3.5 h-3.5" />
                            <span>{pasting ? "..." : "Pegar"}</span>
                        </button>
                    )}

                    {/* Botón Búsqueda */}
                    <motion.button
                        type="submit"
                        disabled={loading || !orderId.trim()}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                        className="shrink-0 flex items-center justify-center gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl md:rounded-2xl bg-primary hover:bg-[#b0060e] text-white font-extrabold text-xs sm:text-sm tracking-wide transition-all shadow-[0_4px_16px_rgba(225,29,72,0.3)] disabled:opacity-40 disabled:hover:bg-primary disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span className="hidden sm:inline">Buscando...</span>
                            </>
                        ) : (
                            <>
                                <span className="hidden sm:inline">Rastrear</span>
                                <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                    </motion.button>
                </div>
            </form>

            {/* Ayuda concisa */}
            <p className="flex items-center justify-center gap-1.5 mt-2.5 text-[11px] text-white/45 text-center px-2">
                <Sparkles className="w-3 h-3 text-primary shrink-0" />
                <span>Usa los primeros 8 caracteres o el enlace de tu correo de confirmación</span>
            </p>
        </div>
    );
}
