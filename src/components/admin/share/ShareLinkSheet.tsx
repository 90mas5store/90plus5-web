'use client';

import { useState } from 'react';
import CopyButton from '@/components/admin/CopyButton';
import Field from '@/components/admin/ui/Field';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import PickerField from '@/components/admin/ui/PickerField';
import Sheet from '@/components/admin/ui/Sheet';
import { HINT } from '@/components/admin/ui/styles';
import { useLoaded } from '@/hooks/useLoaded';
import { productPath } from '@/lib/config/routes';
import { LINK_CHANNELS } from '@/lib/config/share';
import { SITE_URL } from '@/lib/config/site';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import { withSource } from '@/lib/share';
import { createClient } from '@/lib/supabase/client';

const HOME_PATH = '/';

type Team = { name: string } | null;

/** Lo que se puede compartir; el `id` es la ruta de cada página. */
async function loadPages() {
    const { data, error } = await createClient()
        .from('products')
        .select('slug, name, teams ( name )')
        .eq('active', true)
        .is('deleted_at', null)
        .not('slug', 'is', null)
        .order('name');
    if (error) throw error;
    const shirts = data.map(({ slug, name, teams }) => {
        const team = (Array.isArray(teams) ? teams[0] : teams) as Team;
        return { id: productPath(slug), name, detail: team?.name };
    });
    return [{ id: CATALOG_BASE_PATH, name: 'Todo el catálogo' }, ...shirts];
}

function PagePicker({ path, onChange }: { path: string; onChange: (path: string) => void }) {
    const { data: pages, state, load } = useLoaded(loadPages);
    if (state === 'failed') return <LoadFailed onRetry={load} />;
    if (!pages) return <ListLoading label="Cargando las páginas" />;
    return (
        <Field label="Qué compartís">
            {(id) => (
                <PickerField
                    id={id}
                    title="Qué compartís"
                    items={pages}
                    value={path === HOME_PATH ? '' : path}
                    emptyLabel="Página principal"
                    onChange={(picked) => onChange(picked || HOME_PATH)}
                />
            )}
        </Field>
    );
}

interface ShareLinkSheetProps {
    /** Camisa ya elegida. Sin ella se pregunta qué compartir. */
    product?: { name: string; slug: string };
    onClose: () => void;
}

/** Un enlace por red: cada uno lleva la marca con la que Analíticas sabe de dónde llegó la visita. */
export default function ShareLinkSheet({ product, onClose }: ShareLinkSheetProps) {
    const [path, setPath] = useState(product ? productPath(product.slug) : HOME_PATH);
    return (
        <Sheet title={product ? `Compartir ${product.name}` : 'Compartir enlace'} onClose={onClose}>
            <div className="space-y-4 overflow-y-auto px-5 pt-2">
                {!product && <PagePicker path={path} onChange={setPath} />}
                <ul aria-label="Dónde lo vas a poner" className="divide-y divide-white/[0.06]">
                    {LINK_CHANNELS.map(({ id, label }) => (
                        <li key={id} className="flex min-h-12 items-center justify-between gap-3">
                            <span className="text-sm font-bold text-white">{label}</span>
                            {/* La `key` borra el «Copiado» al cambiar de página */}
                            <CopyButton key={path} text={withSource(`${SITE_URL}${path}`, id)} label="Copiar enlace" accessibleLabel={`Copiar enlace para ${label}`} />
                        </li>
                    ))}
                </ul>
                <p className={HINT}>Copiá el de la red donde lo vas a poner. Así Analíticas te dice cuántas visitas trajo cada una.</p>
            </div>
        </Sheet>
    );
}
