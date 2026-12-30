import { INPUT } from '@/components/admin/surfaces';
import { productPath } from '@/lib/config/routes';
import { featuredAlerts, featuredName } from '@/lib/products/editor/featuredAlerts';
import { sanitizeSlugPart } from '@/lib/utils/slug';
import type { ProductForm } from '../useProductForm';
import Field from '@/components/admin/ui/Field';
import FormSection from '@/components/admin/ui/FormSection';
import Switch from '@/components/admin/ui/Switch';
import { NOTICE, TEXT_BUTTON } from '@/components/admin/ui/styles';

const CONTROL = `${INPUT} min-h-11 !text-base sm:!text-sm`;

/** Lo que casi nunca se toca: su lugar en la portada y su dirección en la tienda. */
export default function PlacementSection({ form }: { form: ProductForm }) {
    const { slug, setFields } = form;
    const { formData } = form.draft;
    const occupant = form.catalogs.featuredProducts.find((p) => p.id !== form.productId && p.sort_order === Number(formData.sort_order));

    const alerts = featuredAlerts({
        productId: form.productId,
        draft: form.draft,
        featured: form.catalogs.featuredProducts,
        teams: form.catalogs.teams,
        brands: form.catalogs.brands,
    });
    const alertCount = alerts.length === 0 ? '' : alerts.length === 1 ? ' · 1 aviso' : ` · ${alerts.length} avisos`;

    const slugHint = slug.slugChecking
        ? 'Revisando si está libre…'
        : slug.slugIsUnique === false
          ? 'Ya lo usa otro producto: al guardar se le agrega un número.'
          : 'Si lo cambiás, los enlaces que ya compartiste dejan de funcionar.';

    return (
        <FormSection
            title="Portada y enlace"
            summary={formData.featured ? `Destacado · puesto ${Number(formData.sort_order) + 1}${alertCount}` : 'No sale en destacados'}
            collapsed
        >
            <div className="space-y-4">
                <Switch
                    label="Destacado en la portada"
                    checked={formData.featured}
                    onChange={(featured) => setFields({ featured })}
                />
                {formData.featured && (
                    <Field label="Puesto" hint={occupant && `Hoy está ahí «${featuredName(occupant)}»: al guardar, ese y los que siguen bajan un puesto.`}>
                        {(id) => (
                            <input
                                id={id}
                                inputMode="numeric"
                                value={Number(formData.sort_order) + 1 || ''}
                                onChange={(event) => setFields({ sort_order: Math.max(0, (Number(event.target.value.replace(/\D/g, '')) || 1) - 1) })}
                                className={CONTROL}
                            />
                        )}
                    </Field>
                )}
                <div role="status" className="empty:hidden">
                    {alerts.length > 0 && (
                        <ul className={`${NOTICE} list-disc space-y-1 pl-4`}>
                            {alerts.map((alert) => (
                                <li key={alert}>{alert}</li>
                            ))}
                        </ul>
                    )}
                </div>
                <Field label="Enlace en la tienda" hint={form.productId || slug.slugIsUnique === false ? slugHint : 'Se arma solo con el equipo y el nombre.'}>
                    {(id) => (
                        <input
                            id={id}
                            type="text"
                            autoCapitalize="none"
                            value={formData.slug}
                            onChange={(event) => {
                                slug.setIsAutoSlug(false);
                                // Se deja un guion al final mientras se escribe la palabra siguiente
                                const dash = /[a-z0-9][^a-z0-9]+$/i.test(event.target.value) ? '-' : '';
                                setFields({ slug: sanitizeSlugPart(event.target.value) + dash });
                            }}
                            onBlur={() => setFields({ slug: sanitizeSlugPart(formData.slug) })}
                            className={`${CONTROL} font-mono`}
                        />
                    )}
                </Field>
                {formData.slug && <p className="break-all text-xs text-neutral-500">{productPath(formData.slug)}</p>}
                {!slug.isAutoSlug && (
                    <button type="button" onClick={() => slug.setIsAutoSlug(true)} className={TEXT_BUTTON}>
                        Armarlo solo otra vez
                    </button>
                )}
            </div>
        </FormSection>
    );
}
