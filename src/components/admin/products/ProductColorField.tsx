'use client';

import { useId } from 'react';
import { INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import { FIELD_HEIGHT } from '@/components/admin/ui/styles';
import { colorHexFor, type ColorOption } from '@/lib/catalog/productColor';
import { COLOR_PRESETS, MAX_COLOR_NAME } from '@/lib/config/colors';
import type { AdminProductFormData } from '@/types/adminProduct';

interface ProductColorFieldProps {
    colorName: string;
    colorHex: string;
    existingColors?: ColorOption[];
    onSetFields: (patch: Partial<AdminProductFormData>) => void;
}

/** Lo que muestra el selector de tono cuando el producto todavía no tiene uno. */
const NO_TONE = '#737373';
const HEX = /^#[0-9a-f]{6}$/i;

/** Color principal: se elige con un toque o se escribe, y el tono se puede ajustar. */
export default function ProductColorField({ colorName, colorHex, existingColors = [], onSetFields }: ProductColorFieldProps) {
    const listId = useId();
    const names = new Set([...COLOR_PRESETS, ...existingColors].map(({ name }) => name));

    const setColor = (name: string) => {
        // Un tono elegido a mano se queda al escribir el nombre; el que venía del nombre anterior, no
        const chosenByHand = colorHex !== '' && colorHexFor(colorName, existingColors) !== colorHex;
        onSetFields({ color_name: name, color_hex: colorHexFor(name, existingColors) || (name && chosenByHand ? colorHex : '') });
    };

    return (
        <div>
            <Field label="Color principal" hint="Con esto la prenda aparece cuando buscan «camisa negra».">
                {(id) => (
                    <div className="relative">
                        <input
                            id={id}
                            type="text"
                            list={listId}
                            maxLength={MAX_COLOR_NAME}
                            value={colorName}
                            onChange={(event) => setColor(event.target.value)}
                            placeholder="Ej. Blanco, o Blanco / Rojo"
                            className={`${INPUT} ${FIELD_HEIGHT} !pl-12 !text-base sm:!text-sm`}
                        />
                        <span className="absolute inset-y-0 left-0 flex w-11 items-center justify-center focus-within:ring-2 focus-within:ring-white/40" title="Ajustar el tono">
                            <span aria-hidden className="h-5 w-5 rounded-full border border-white/30" style={{ backgroundColor: colorHex || 'transparent' }} />
                            <input
                                type="color"
                                aria-label="Ajustar el tono"
                                value={HEX.test(colorHex) ? colorHex : NO_TONE}
                                onChange={(event) => onSetFields({ color_hex: event.target.value.toUpperCase() })}
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            />
                        </span>
                        <datalist id={listId}>
                            {[...names].map((name) => (
                                <option key={name} value={name} />
                            ))}
                        </datalist>
                    </div>
                )}
            </Field>
            <div className="-ml-2.5 mt-1 flex flex-wrap" role="group" aria-label="Colores rápidos">
                {COLOR_PRESETS.map(({ name, hex }) => {
                    const selected = colorName.trim().toLowerCase() === name.toLowerCase();
                    return (
                        <button
                            key={name}
                            type="button"
                            title={name}
                            aria-label={name}
                            aria-pressed={selected}
                            onClick={() => (selected ? onSetFields({ color_name: '', color_hex: '' }) : onSetFields({ color_name: name, color_hex: hex }))}
                            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95"
                        >
                            <span
                                className={`h-6 w-6 rounded-full border border-white/30 ${selected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0a0c10]' : ''}`}
                                style={{ backgroundColor: hex }}
                            />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
