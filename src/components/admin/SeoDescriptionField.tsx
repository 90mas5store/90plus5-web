'use client';

import { INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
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
    const length = value.trim().length;
    const hint = [
        length === 0 ? 'Vacío se escribe solo, con datos del catálogo.' : `${length} caracteres.`,
        length > RECOMMENDED_MAX && `Es mejor menos de ${RECOMMENDED_MAX}.`,
        slug && `Sale al final de ${catalogPathFor(entityKey, slug)}`,
    ].filter(Boolean).join(' ');

    return (
        <Field label="Texto para Google (opcional)" hint={hint}>
            {(id) => (
                <textarea
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    rows={4}
                    className={`${INPUT} leading-relaxed`}
                    placeholder="Qué versiones manejás, tallas y por qué comprarla aquí"
                />
            )}
        </Field>
    );
}
