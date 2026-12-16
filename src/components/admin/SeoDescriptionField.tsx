'use client';

import { catalogPathFor, type CatalogPrimaryKey } from '@/lib/seo/catalogRoutes';

interface SeoDescriptionFieldProps {
    value: string;
    onChange: (value: string) => void;
    /** Tipo de página limpia (equipo, liga, categoría, marca) */
    entityKey: CatalogPrimaryKey;
    slug: string;
}

/** Largo recomendado: suficiente para dar contexto sin volverse un muro de texto. */
const RECOMMENDED_MAX = 700;

/**
 * Texto SEO editable de una página limpia del catálogo. Si queda vacío, la tienda
 * genera uno automático con datos reales (cantidad, versiones, precios, entrega).
 */
export default function SeoDescriptionField({ value, onChange, entityKey, slug }: SeoDescriptionFieldProps) {
    const path = slug ? catalogPathFor(entityKey, slug) : null;
    const length = value.trim().length;

    return (
        <div>
            <label className="text-[11px] font-bold uppercase text-neutral-400 mb-1.5 block tracking-wider">
                Texto SEO de la página
            </label>
            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                rows={4}
                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all leading-relaxed"
                placeholder="Opcional. Ej: qué versiones manejan, tallas, para quién es, por qué comprarla aquí. Separa párrafos con una línea en blanco."
            />
            <p className="mt-1.5 text-[11px] text-neutral-500 leading-snug">
                {length === 0
                    ? 'Vacío: se muestra un texto automático con datos reales del catálogo.'
                    : `${length} caracteres${length > RECOMMENDED_MAX ? ' · recomendado: menos de ' + RECOMMENDED_MAX : ''}.`}
                {path && <> Aparece al final de <span className="font-mono text-neutral-400">{path}</span>.</>}
            </p>
        </div>
    );
}
