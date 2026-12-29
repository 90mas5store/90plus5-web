import { ExternalLink } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import FormSection from '@/components/admin/ui/FormSection';
import Field from '@/components/admin/ui/Field';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { collectionPath, generateSlug, withSlug, type SpecialBanner } from './types';
import type { BannerEditorState } from './useBannerEditor';

interface BannerAddressProps {
    editor: BannerEditorState;
    set: (patch: Partial<SpecialBanner>) => void;
}

const CATALOG = '/catalogo';

/** A dónde lleva la colección y en qué lugar sale. Se llena solo: casi nunca hay que tocarlo. */
export default function BannerAddress({ editor, set }: BannerAddressProps) {
    const { banner, setBanner } = editor;
    const slug = banner.slug ?? '';
    return (
        <FormSection collapsed title="Dirección y orden" summary={banner.link_url || (slug ? collectionPath(slug) : CATALOG)}>
            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Dirección de su página" hint="Sin llenar, sale del título.">
                    {(id) => (
                        <input id={id} value={slug} autoCapitalize="none" onChange={(event) => setBanner((prev) => withSlug(prev, generateSlug(event.target.value)))} className={CONTROL} />
                    )}
                </Field>
                <Field label="El botón lleva a" hint="Puede ser su página, el catálogo u otra dirección de la tienda.">
                    {(id) => <input id={id} value={banner.link_url ?? ''} autoCapitalize="none" placeholder={CATALOG} onChange={(event) => set({ link_url: event.target.value })} className={CONTROL} />}
                </Field>
                <Field label="Orden" hint="El número más bajo sale primero.">
                    {(id) => (
                        <input id={id} type="number" inputMode="numeric" value={banner.sort_order ?? 0} onChange={(event) => set({ sort_order: Number(event.target.value) || 0 })} className={CONTROL} />
                    )}
                </Field>
            </div>
            {banner.id && slug && (
                <a href={collectionPath(slug)} target="_blank" rel="noopener noreferrer" className={`mt-2 ${TEXT_BUTTON}`}>
                    <ExternalLink aria-hidden className="h-4 w-4" />
                    Ver su página
                </a>
            )}
        </FormSection>
    );
}
