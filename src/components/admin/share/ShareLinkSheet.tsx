'use client';

import { useState } from 'react';
import CopyButton from '@/components/admin/CopyButton';
import Field from '@/components/admin/ui/Field';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import PickerField from '@/components/admin/ui/PickerField';
import Sheet from '@/components/admin/ui/Sheet';
import { HINT } from '@/components/admin/ui/styles';
import { useLoaded } from '@/hooks/useLoaded';
import { productTarget, type ShareTarget } from '@/lib/admin/shareTarget';
import { LINK_CHANNELS } from '@/lib/config/share';
import { SITE_URL } from '@/lib/config/site';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import { withSource } from '@/lib/share';
import { createClient } from '@/lib/supabase/client';

const HOME: ShareTarget = { path: '/', name: 'Página principal' };
const CATALOG: ShareTarget = { path: CATALOG_BASE_PATH, name: 'Todo el catálogo' };

type Named = { name: string } | { name: string }[] | null;
const nameOf = (value: Named) => (Array.isArray(value) ? value[0] : value)?.name;

/** Las camisas a la venta, por equipo, y las de la misma con la temporada más nueva primero. */
async function loadPages(): Promise<ShareTarget[]> {
    const { data, error } = await createClient()
        .from('products')
        .select('slug, name, season, gender, color_name, teams ( name ), brands ( name )')
        .eq('active', true)
        .is('deleted_at', null)
        .not('slug', 'is', null)
        .order('season', { ascending: false, nullsFirst: false });
    if (error) throw error;
    const shirts = data.map(({ slug, name, season, gender, color_name, teams, brands }) =>
        productTarget({ slug, name, season, gender, color: color_name, owner: nameOf(teams) ?? nameOf(brands) })
    );
    return [CATALOG, ...shirts.sort((a, b) => a.name.localeCompare(b.name, 'es'))];
}

function PagePicker({ target, onChange }: { target: ShareTarget; onChange: (target: ShareTarget) => void }) {
    const { data: pages, state, load } = useLoaded(loadPages);
    if (state === 'failed') return <LoadFailed onRetry={load} />;
    if (!pages) return <ListLoading label="Cargando las páginas" />;
    return (
        <Field label="Qué compartís" hint={target.detail}>
            {(id) => (
                <PickerField
                    id={id}
                    title="Qué compartís"
                    items={pages.map(({ path, name, detail }) => ({ id: path, name, detail }))}
                    value={target === HOME ? '' : target.path}
                    emptyLabel={HOME.name}
                    onChange={(picked) => onChange(pages.find(({ path }) => path === picked) ?? HOME)}
                />
            )}
        </Field>
    );
}

interface ShareLinkSheetProps {
    /** Camisa ya elegida. Sin ella se pregunta qué compartir. */
    product?: ShareTarget;
    onClose: () => void;
}

/** Un enlace por red: cada uno lleva la marca con la que Analíticas sabe de dónde llegó la visita. */
export default function ShareLinkSheet({ product, onClose }: ShareLinkSheetProps) {
    const [target, setTarget] = useState(product ?? HOME);
    return (
        <Sheet title={product ? `Compartir ${product.name}` : 'Compartir enlace'} onClose={onClose}>
            <div className="space-y-4 overflow-y-auto px-5 pt-2">
                {product ? <p className={HINT}>{product.detail}</p> : <PagePicker target={target} onChange={setTarget} />}
                <ul aria-label="Dónde lo vas a poner" className="divide-y divide-white/[0.06]">
                    {LINK_CHANNELS.map(({ id, label }) => (
                        <li key={id} className="flex min-h-12 items-center justify-between gap-3">
                            <span className="text-sm font-bold text-white">{label}</span>
                            {/* La `key` borra el «Copiado» al cambiar de página */}
                            <CopyButton key={target.path} text={withSource(`${SITE_URL}${target.path}`, id)} label="Copiar enlace" accessibleLabel={`Copiar enlace para ${label}`} />
                        </li>
                    ))}
                </ul>
                <p className={HINT}>Copiá el de la red donde lo vas a poner. Así Analíticas te dice cuántas visitas trajo cada una.</p>
            </div>
        </Sheet>
    );
}
