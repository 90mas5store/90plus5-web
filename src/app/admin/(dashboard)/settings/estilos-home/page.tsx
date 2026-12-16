'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
    Save,
    RefreshCw,
    Loader2,
    Eye,
    RotateCcw,
    Layers,
} from 'lucide-react';
import useToastMessage from '@/hooks/useToastMessage';
import {
    HomeStylesSettings,
    StyleCardConfig,
    DEFAULT_HOME_STYLES_SETTINGS,
} from '@/lib/homeStylesSettings';

const CARD_KEYS = ['card1', 'card2', 'card3'] as const;
type CardKey = (typeof CARD_KEYS)[number];

export default function AdminHomeStylesSettingsPage() {
    const toast = useToastMessage();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [updatedAt, setUpdatedAt] = useState<string | null>(null);

    const [form, setForm] = useState<HomeStylesSettings>(DEFAULT_HOME_STYLES_SETTINGS);

    const loadConfig = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/settings/home-styles');
            if (!res.ok) throw new Error('Error al consultar configuración');
            const data = await res.json();
            if (data.card1) {
                setForm({
                    enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
                    title: data.title || DEFAULT_HOME_STYLES_SETTINGS.title,
                    subtitle: data.subtitle || DEFAULT_HOME_STYLES_SETTINGS.subtitle,
                    card1: { ...DEFAULT_HOME_STYLES_SETTINGS.card1, ...(data.card1 || {}) },
                    card2: { ...DEFAULT_HOME_STYLES_SETTINGS.card2, ...(data.card2 || {}) },
                    card3: { ...DEFAULT_HOME_STYLES_SETTINGS.card3, ...(data.card3 || {}) },
                });
                setUpdatedAt(data.updated_at || null);
            }
        } catch (err) {
            console.error('Error loading home styles config:', err);
            toast.error('Error al cargar la configuración de estilos');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadConfig();
    }, [loadConfig]);

    const updateCard = (key: CardKey, updates: Partial<StyleCardConfig>) => {
        setForm((prev) => ({ ...prev, [key]: { ...prev[key], ...updates } }));
    };

    const handleResetDefaults = () => {
        if (confirm('¿Restaurar los textos originales recomendados de la Guía de Estilos?')) {
            setForm(DEFAULT_HOME_STYLES_SETTINGS);
            toast.info('Se restablecieron los textos sugeridos. Haz clic en Guardar Cambios para aplicar.');
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.title.trim()) {
            toast.error('El título principal no puede estar vacío');
            return;
        }

        setSaving(true);
        try {
            const res = await fetch('/api/admin/settings/home-styles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Error al guardar');

            toast.success('¡Guía de Estilos actualizada con éxito en la tienda!');
            setUpdatedAt(new Date().toISOString());
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : 'Error desconocido';
            console.error('Error saving home styles:', err);
            toast.error(errorMsg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-16">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-white/50 mb-1">
                        <Link href="/admin" className="hover:text-white transition-colors">Admin</Link>
                        <span>/</span>
                        <Link href="/admin/settings/banners" className="hover:text-white transition-colors">Configuración</Link>
                        <span>/</span>
                        <span className="text-white">Guía de Estilos (Home)</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                        <Layers className="w-7 h-7 text-primary" />
                        <span>Guía de Estilos y Versiones</span>
                    </h1>
                    <p className="text-sm text-gray-400 mt-1">
                        Edita el título, las descripciones y los enlaces de las 3 versiones que se listan en el Home.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleResetDefaults}
                        className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Restaurar textos originales"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Restaurar Originales</span>
                    </button>
                    <button
                        type="button"
                        onClick={loadConfig}
                        disabled={loading}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                        title="Refrescar datos"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-white/50 space-y-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-sm">Cargando configuración de la sección...</p>
                </div>
            ) : (
                <form onSubmit={handleSave} className="space-y-6">
                    {/* 🔴 PREVISUALIZACIÓN EN VIVO: misma estructura que HomeEditorialBento (lista con divisores) */}
                    <div className="rounded-2xl border border-white/10 bg-[#07080a] p-5 sm:p-6 space-y-4 shadow-xl">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white flex items-center gap-2">
                                <Eye className="w-4 h-4 text-primary" />
                                <span>Previsualización en Vivo</span>
                            </span>
                            <span className="text-white/60">
                                {form.enabled ? 'Sección visible' : 'Sección oculta'}
                            </span>
                        </div>

                        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8 pt-2">
                            <div>
                                <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                                    {form.title}
                                </h3>
                                {form.subtitle && (
                                    <p className="text-xs sm:text-sm text-white/80 mt-1.5 leading-relaxed">
                                        {form.subtitle}
                                    </p>
                                )}
                            </div>

                            <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                                {CARD_KEYS.map((key) => (
                                    <li key={key} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-6">
                                        <div>
                                            <h4 className="text-base sm:text-lg font-black text-white uppercase tracking-tight">
                                                {form[key].title}
                                            </h4>
                                            <p className="text-xs text-white/80 leading-relaxed mt-0.5 line-clamp-2">
                                                {form[key].subtitle}
                                            </p>
                                        </div>
                                        <span className="text-xs font-bold text-white underline decoration-white/30 underline-offset-4 whitespace-nowrap">
                                            {form[key].buttonText} →
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* ⚙️ CONTROLES GENERALES DE LA SECCIÓN */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/10 pb-4">
                            <div>
                                <label className="text-sm font-bold text-white block">Visibilidad de la Sección</label>
                                <span className="text-xs text-white/50">Mostrar u ocultar la guía de versiones en el Home</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setForm((prev) => ({ ...prev, enabled: !prev.enabled }))}
                                className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer ${
                                    form.enabled ? 'bg-primary' : 'bg-white/20'
                                }`}
                            >
                                <div
                                    className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-1 ${
                                        form.enabled ? 'left-6' : 'left-1'
                                    }`}
                                />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                            <div>
                                <label className="text-xs font-bold text-white/60 uppercase tracking-wider block mb-1">
                                    Título Principal
                                </label>
                                <input
                                    type="text"
                                    value={form.title}
                                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                                    className="w-full bg-[#12131a] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-white/60 uppercase tracking-wider block mb-1">
                                    Subtítulo de la Sección
                                </label>
                                <input
                                    type="text"
                                    value={form.subtitle}
                                    onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                                    className="w-full bg-[#12131a] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 🗂️ EDICIÓN DE LAS 3 FILAS */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] divide-y divide-white/[0.06]">
                        {CARD_KEYS.map((key, idx) => (
                            <div key={key} className="p-5 space-y-3.5">
                                <h3 className="text-sm font-bold text-white">
                                    Fila {idx + 1} <span className="text-white/50 font-medium">· {form[key].title}</span>
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                                    <div className="sm:col-span-12">
                                        <label className="text-[11px] font-bold text-white/60 uppercase block mb-1">Título</label>
                                        <input
                                            type="text"
                                            value={form[key].title}
                                            onChange={(e) => updateCard(key, { title: e.target.value })}
                                            className="w-full bg-[#12131a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                                        />
                                    </div>
                                    <div className="sm:col-span-12">
                                        <label className="text-[11px] font-bold text-white/60 uppercase block mb-1">Descripción</label>
                                        <textarea
                                            rows={2}
                                            value={form[key].subtitle}
                                            onChange={(e) => updateCard(key, { subtitle: e.target.value })}
                                            className="w-full bg-[#12131a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                                        />
                                    </div>
                                    <div className="sm:col-span-6">
                                        <label className="text-[11px] font-bold text-white/60 uppercase block mb-1">Texto del enlace</label>
                                        <input
                                            type="text"
                                            value={form[key].buttonText}
                                            onChange={(e) => updateCard(key, { buttonText: e.target.value })}
                                            className="w-full bg-[#12131a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                                        />
                                    </div>
                                    <div className="sm:col-span-6">
                                        <label className="text-[11px] font-bold text-white/60 uppercase block mb-1">Enlace (URL)</label>
                                        <input
                                            type="text"
                                            value={form[key].href}
                                            onChange={(e) => updateCard(key, { href: e.target.value })}
                                            className="w-full bg-[#12131a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary font-mono"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Barra de Guardado */}
                    <div className="sticky bottom-4 z-40 rounded-2xl border border-white/15 bg-black/90 backdrop-blur-md p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xl">
                        <div className="text-xs text-white/60 text-center sm:text-left">
                            {updatedAt ? (
                                <span>Última actualización: <strong className="text-white">{new Date(updatedAt).toLocaleString('es-HN')}</strong></span>
                            ) : (
                                <span>Los cambios se reflejarán instantáneamente en la portada de la tienda.</span>
                            )}
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-black text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
                            >
                                {saving ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Guardando cambios...</span>
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        <span>Guardar Cambios</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            )}
        </div>
    );
}
