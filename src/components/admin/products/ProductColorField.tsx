'use client';

import { Palette } from 'lucide-react';
import type { AdminProductFormData } from '@/types/adminProduct';
import { COLOR_PRESETS, MAX_COLOR_NAME } from '@/lib/config/colors';
import { colorHexFor, type ColorOption } from '@/lib/catalog/productColor';

interface ProductColorFieldProps {
    colorName: string;
    colorHex: string;
    existingColors?: ColorOption[];
    onSetFields: (patch: Partial<AdminProductFormData>) => void;
}

/** Color principal de una prenda. Los tenis usan su propia tarjeta, que además agrupa modelos por color. */
export default function ProductColorField({
    colorName,
    colorHex,
    existingColors = [],
    onSetFields,
}: ProductColorFieldProps) {
    const setColor = (name: string) =>
        onSetFields({ color_name: name, color_hex: colorHexFor(name, existingColors) });
    const names = new Set([...COLOR_PRESETS, ...existingColors].map(({ name }) => name));

    return (
        <div className="md:col-span-2">
            <label
                htmlFor="product-color"
                className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5"
            >
                <Palette className="w-3 h-3 text-zinc-400" />
                <span>Color principal</span>
            </label>
            <div className="relative">
                <span
                    aria-hidden
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border border-white/30"
                    style={{ backgroundColor: colorHex || 'transparent' }}
                />
                <input
                    id="product-color"
                    type="text"
                    list="product-color-options"
                    maxLength={MAX_COLOR_NAME}
                    value={colorName}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Ej. Blanco, o Blanco / Rojo"
                    aria-describedby="product-color-help"
                    className="w-full bg-[#14151b] border border-white/10 hover:border-white/20 focus:border-primary/80 focus:ring-2 focus:ring-primary/20 rounded-2xl pl-11 pr-4 py-3.5 text-white placeholder-zinc-500 font-medium transition-all text-sm outline-none shadow-inner"
                />
                <datalist id="product-color-options">
                    {[...names].map((name) => (
                        <option key={name} value={name} />
                    ))}
                </datalist>
            </div>
            <div className="flex flex-wrap gap-1 mt-2 -ml-1.5" role="group" aria-label="Colores rápidos">
                {COLOR_PRESETS.map(({ name, hex }) => {
                    const selected = colorName.trim().toLowerCase() === name.toLowerCase();
                    return (
                        <button
                            key={name}
                            type="button"
                            title={name}
                            aria-label={name}
                            aria-pressed={selected}
                            onClick={() => setColor(selected ? '' : name)}
                            className="w-10 h-10 flex items-center justify-center rounded-full cursor-pointer active:scale-[0.96] transition-transform"
                        >
                            <span
                                className={`w-6 h-6 rounded-full border border-white/30 ${
                                    selected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0d0e12]' : ''
                                }`}
                                style={{ backgroundColor: hex }}
                            />
                        </button>
                    );
                })}
            </div>
            <p id="product-color-help" className="text-xs text-zinc-400 mt-1">
                Tocá un color o escribilo. Con esto la prenda aparece cuando buscan «camisa negra».
            </p>
        </div>
    );
}
