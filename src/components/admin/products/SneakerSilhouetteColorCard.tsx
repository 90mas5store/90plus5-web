'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Footprints, Sparkles, Palette, Plus, X, Check } from 'lucide-react';
import { AdminProductFormData, CatalogItem } from '@/types/adminProduct';
import { SNEAKER_COLOR_PRESETS } from '@/lib/utils/shoeSizes';
import { sanitizeSlugPart } from '@/lib/utils/slug';

export interface AdminColorOption {
    name: string;
    hex: string;
}

interface SneakerSilhouetteColorCardProps {
    formData: AdminProductFormData;
    brands: CatalogItem[];
    existingModelGroups: string[];
    existingColors?: AdminColorOption[];
    onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => void;
    onSetFields?: (patch: Partial<AdminProductFormData>) => void;
}

const CUSTOM_COLORS_STORAGE_KEY = '90plus5_admin_custom_colors_v1';

function normalizeHex(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    return withHash.toUpperCase();
}

function isValidHex6(hex: string): boolean {
    return /^#[0-9A-F]{6}$/i.test(hex.trim());
}

export default function SneakerSilhouetteColorCard({
    formData,
    brands,
    existingModelGroups,
    existingColors = [],
    onChange,
    onSetFields,
}: SneakerSilhouetteColorCardProps) {
    const [savedCustomColors, setSavedCustomColors] = useState<AdminColorOption[]>([]);
    const [hexInput, setHexInput] = useState<string>(formData.color_hex || '');
    const [justSavedToast, setJustSavedToast] = useState(false);

    // Cargar colores personalizados guardados en localStorage
    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(CUSTOM_COLORS_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setSavedCustomColors(
                        parsed.filter(
                            (c): c is AdminColorOption =>
                                Boolean(c && typeof c.name === 'string' && typeof c.hex === 'string')
                        )
                    );
                }
            }
        } catch {
            // Ignore storage read errors
        }
    }, []);

    // Sincronizar input HEX si el formulario cambia externamente (ej. al clonar color o elegir preset)
    useEffect(() => {
        setHexInput(formData.color_hex || '');
    }, [formData.color_hex]);

    const persistCustomColors = (next: AdminColorOption[]) => {
        setSavedCustomColors(next);
        try {
            window.localStorage.setItem(CUSTOM_COLORS_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // Ignore storage write errors
        }
    };

    // Unificar colores personalizados (localStorage + ya usados en Supabase) sin duplicar predeterminados
    const customPalette = useMemo(() => {
        const presetNames = new Set(SNEAKER_COLOR_PRESETS.map((p) => p.name.toLowerCase()));
        const seen = new Set<string>();
        const merged: (AdminColorOption & { isLocal: boolean })[] = [];

        for (const c of savedCustomColors) {
            const key = c.name.trim().toLowerCase();
            if (!key || presetNames.has(key) || seen.has(key)) continue;
            seen.add(key);
            merged.push({ name: c.name.trim(), hex: normalizeHex(c.hex) || '#94A3B8', isLocal: true });
        }

        for (const c of existingColors) {
            const key = c.name.trim().toLowerCase();
            if (!key || presetNames.has(key) || seen.has(key)) continue;
            seen.add(key);
            merged.push({ name: c.name.trim(), hex: normalizeHex(c.hex) || '#94A3B8', isLocal: false });
        }

        return merged;
    }, [savedCustomColors, existingColors]);

    const allKnownColorNames = useMemo(() => {
        const set = new Set<string>();
        SNEAKER_COLOR_PRESETS.forEach((p) => set.add(p.name.trim().toLowerCase()));
        customPalette.forEach((c) => set.add(c.name.trim().toLowerCase()));
        return set;
    }, [customPalette]);

    const updateFields = (patch: Partial<AdminProductFormData>) => {
        if (onSetFields) {
            onSetFields(patch);
        }
    };

    const handleAutoGenerateModelGroup = () => {
        const brandName = brands.find((b) => b.id === formData.brand_id)?.name || '';
        const candidate = sanitizeSlugPart(`${brandName} ${formData.name}`.trim());
        if (!candidate) return;
        updateFields({ model_group: candidate });
    };

    const handleSelectSwatch = (swatch: AdminColorOption) => {
        const currentName = formData.color_name.trim();
        const shouldReplaceName =
            !currentName || allKnownColorNames.has(currentName.toLowerCase());

        updateFields({
            color_hex: swatch.hex,
            color_name: shouldReplaceName ? swatch.name : currentName,
        });
    };

    const handleHexTextChange = (val: string) => {
        const cleaned = val.replace(/[^#0-9a-fA-F]/g, '').slice(0, 7);
        setHexInput(cleaned);

        const normalized = normalizeHex(cleaned);
        if (isValidHex6(normalized) || cleaned === '') {
            updateFields({ color_hex: cleaned === '' ? '' : normalized });
        }
    };

    const effectivePickerHex = isValidHex6(formData.color_hex || '')
        ? formData.color_hex
        : '#F8FAFC';

    const canSaveCustomColor = Boolean(
        formData.color_name.trim().length >= 2 &&
            isValidHex6(effectivePickerHex) &&
            !allKnownColorNames.has(formData.color_name.trim().toLowerCase())
    );

    const handleSaveToCustomPalette = () => {
        const cleanName = formData.color_name.trim();
        const cleanHex = normalizeHex(effectivePickerHex);
        if (!cleanName || !isValidHex6(cleanHex)) return;

        const next = [
            { name: cleanName, hex: cleanHex },
            ...savedCustomColors.filter(
                (c) => c.name.trim().toLowerCase() !== cleanName.toLowerCase()
            ),
        ];
        persistCustomColors(next);
        updateFields({ color_name: cleanName, color_hex: cleanHex });
        setJustSavedToast(true);
        setTimeout(() => setJustSavedToast(false), 1800);
    };

    const handleRemoveLocalColor = (nameToRemove: string) => {
        const next = savedCustomColors.filter(
            (c) => c.name.trim().toLowerCase() !== nameToRemove.trim().toLowerCase()
        );
        persistCustomColors(next);
    };

    return (
        <div className="md:col-span-2 bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-5">
            {/* Encabezado homologado */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06]">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                        <Footprints className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
                            Silueta y Color (Colores Hermanos)
                        </h3>
                        <p className="text-[11px] text-neutral-400">
                            Agrupá varios colores del mismo modelo y creá cualquier tono personalizado libremente.
                        </p>
                    </div>
                </div>
                {onSetFields && (formData.name || formData.brand_id) && (
                    <button
                        type="button"
                        onClick={handleAutoGenerateModelGroup}
                        className="bg-white/5 hover:bg-white/10 active:scale-[0.98] text-neutral-300 hover:text-white border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <span>Auto-generar silueta</span>
                    </button>
                )}
            </div>

            {/* 1. Silueta (model_group) */}
            <div className="space-y-2">
                <label className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                    Código de Silueta (Grupo común)
                </label>
                <input
                    type="text"
                    name="model_group"
                    list="existing-model-groups-list"
                    value={formData.model_group}
                    onChange={(e) => {
                        if (onSetFields) {
                            onSetFields({
                                model_group: sanitizeSlugPart(e.target.value),
                            });
                        } else {
                            onChange(e);
                        }
                    }}
                    placeholder="ej. adidas-samba-og, nike-dunk-low"
                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                />
                <datalist id="existing-model-groups-list">
                    {existingModelGroups.map((mg) => (
                        <option key={mg} value={mg} />
                    ))}
                </datalist>

                {existingModelGroups.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mr-1">
                            Siluetas existentes:
                        </span>
                        {existingModelGroups.slice(0, 8).map((mg) => {
                            const active = formData.model_group === mg;
                            return (
                                <button
                                    key={mg}
                                    type="button"
                                    onClick={() => updateFields({ model_group: mg })}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer active:scale-[0.98] border ${
                                        active
                                            ? 'bg-white text-black border-white font-extrabold'
                                            : 'bg-white/[0.04] hover:bg-white/10 text-neutral-300 border-white/[0.08]'
                                    }`}
                                >
                                    {mg}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* 2. Creador Libre de Color (Nombre + Color Picker Visual + HEX Editable) */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-black/35 border border-white/[0.07] space-y-3.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-primary" />
                        <span>Color del Producto (Libre o Personalizado)</span>
                    </span>

                    {/* Vista previa en tiempo real */}
                    {(formData.color_name || formData.color_hex) && (
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.09] text-[11px] font-semibold text-white">
                            <span
                                className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                                style={{ backgroundColor: effectivePickerHex }}
                            />
                            <span>{formData.color_name || 'Sin nombre'}</span>
                            {formData.color_hex && (
                                <span className="font-mono text-[10px] text-neutral-400">
                                    {formData.color_hex.toUpperCase()}
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={() => updateFields({ color_name: '', color_hex: '' })}
                                title="Limpiar color"
                                className="text-neutral-400 hover:text-white ml-0.5 cursor-pointer"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    {/* Nombre comercial del color */}
                    <div className="sm:col-span-6">
                        <label className="block text-[10.5px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                            Nombre del Color
                        </label>
                        <input
                            type="text"
                            name="color_name"
                            value={formData.color_name}
                            onChange={onChange}
                            placeholder="Ej. Vino Tinto / Sail, Panda, Menta..."
                            className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                        />
                    </div>

                    {/* Picker visual + Código HEX editable */}
                    <div className="sm:col-span-4">
                        <label className="block text-[10.5px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                            Tono Visual / HEX
                        </label>
                        <div className="flex items-center gap-2">
                            <label
                                title="Elegir cualquier tono libremente"
                                className="relative w-10 h-10 rounded-xl border border-white/20 overflow-hidden shrink-0 cursor-pointer shadow-inner hover:border-white/40 transition-colors"
                                style={{ backgroundColor: effectivePickerHex }}
                            >
                                <input
                                    type="color"
                                    aria-label="Selector libre de color"
                                    value={effectivePickerHex}
                                    onChange={(e) => {
                                        const nextHex = e.target.value.toUpperCase();
                                        setHexInput(nextHex);
                                        updateFields({ color_hex: nextHex });
                                    }}
                                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                                />
                            </label>
                            <input
                                type="text"
                                value={hexInput}
                                onChange={(e) => handleHexTextChange(e.target.value)}
                                placeholder="#DC2626"
                                maxLength={7}
                                className="flex-1 min-w-0 bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white font-mono uppercase placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                            />
                        </div>
                    </div>

                    {/* Botón Guardar en Paleta Reutilizable */}
                    <div className="sm:col-span-2">
                        <button
                            type="button"
                            onClick={handleSaveToCustomPalette}
                            disabled={!canSaveCustomColor}
                            title={
                                canSaveCustomColor
                                    ? 'Guardar este color personalizado para reutilizarlo con 1 clic'
                                    : 'Escribí un nombre nuevo y elegí un tono para guardarlo en tu paleta'
                            }
                            className={`w-full h-10 rounded-xl px-3 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                                justSavedToast
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                    : canSaveCustomColor
                                    ? 'bg-white text-black hover:bg-neutral-200 shadow-sm cursor-pointer'
                                    : 'bg-white/[0.04] text-neutral-500 border border-white/[0.06] cursor-not-allowed'
                            }`}
                        >
                            {justSavedToast ? (
                                <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Guardado</span>
                                </>
                            ) : (
                                <>
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Guardar</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* 3. Paleta de Colores Personalizados (creados por el admin / usados en catálogo) */}
            {customPalette.length > 0 && (
                <div className="space-y-2">
                    <span className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                        Tus Colores Personalizados ({customPalette.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        {customPalette.map((custom) => {
                            const isSelected =
                                formData.color_name?.trim().toLowerCase() ===
                                    custom.name.toLowerCase() &&
                                formData.color_hex?.toLowerCase() === custom.hex.toLowerCase();

                            return (
                                <div
                                    key={custom.name}
                                    className={`inline-flex items-center rounded-xl border transition-all ${
                                        isSelected
                                            ? 'bg-white text-black border-white font-extrabold shadow-sm'
                                            : 'bg-white/5 hover:bg-white/10 text-neutral-200 border-white/[0.09]'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleSelectSwatch(custom)}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold cursor-pointer active:scale-[0.98]"
                                    >
                                        <span
                                            className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                                            style={{ backgroundColor: custom.hex }}
                                        />
                                        <span>{custom.name}</span>
                                    </button>
                                    {custom.isLocal && (
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveLocalColor(custom.name)}
                                            title="Quitar de tu paleta local"
                                            className={`pr-2 pl-0.5 py-1.5 transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'text-black/50 hover:text-black'
                                                    : 'text-neutral-500 hover:text-red-400'
                                            }`}
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 4. Colores Predeterminados Rápidos */}
            <div className="space-y-2">
                <span className="block text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                    Colores Predeterminados (1-Clic)
                </span>
                <div className="flex flex-wrap gap-1.5">
                    {SNEAKER_COLOR_PRESETS.map((preset) => {
                        const isSelected =
                            formData.color_hex?.toLowerCase() === preset.hex.toLowerCase() &&
                            (!formData.color_name.trim() ||
                                formData.color_name.trim().toLowerCase() ===
                                    preset.name.toLowerCase());

                        return (
                            <button
                                key={preset.name}
                                type="button"
                                onClick={() => handleSelectSwatch(preset)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-[0.98] border ${
                                    isSelected
                                        ? 'bg-white text-black border-white font-extrabold shadow-sm'
                                        : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/[0.08]'
                                }`}
                            >
                                <span
                                    className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                                    style={{ backgroundColor: preset.hex }}
                                />
                                <span>{preset.name}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
