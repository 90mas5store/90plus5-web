'use client';

import { useState } from 'react';
import { Image as ImageIcon, Plus } from 'lucide-react';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Switch from '@/components/admin/ui/Switch';
import BannerEditor from './BannerEditor';
import { copyOf, newBanner, type SpecialBanner } from './types';
import { useBannerList } from './useBannerList';

interface Open {
    draft: Partial<SpecialBanner>;
    productsOf?: string;
}

/** Las colecciones de la portada: primero la lista y, al tocar una, su editor. */
export default function BannersScreen() {
    const { banners, state, nextOrder, load, setActive, remove } = useBannerList();
    const [open, setOpen] = useState<Open | null>(null);

    if (open) {
        return (
            <BannerEditor
                key={open.draft.id ?? `nueva-${open.productsOf ?? ''}`}
                draft={open.draft}
                productsOf={open.productsOf}
                banners={banners}
                onSaved={load}
                onClose={() => setOpen(null)}
                onDuplicate={(banner) => setOpen({ draft: copyOf(banner, nextOrder), productsOf: banner.id })}
                onDelete={async (banner) => {
                    if (await remove(banner)) setOpen(null);
                }}
            />
        );
    }

    const active = banners.filter((banner) => banner.active);
    return (
        <section className={CARD}>
            <SectionHeader
                title="Colecciones"
                count={state === 'ready' ? `${active.length} en la portada` : undefined}
                description="Salen en la portada en este orden. Cada una tiene su foto, sus textos y sus camisas."
            >
                <button type="button" onClick={() => setOpen({ draft: newBanner(nextOrder) })} disabled={state !== 'ready'} className={`${PRIMARY} min-h-11`}>
                    <Plus aria-hidden className="h-4 w-4" />
                    Nueva
                </button>
            </SectionHeader>
            {state === 'loading' && <ListLoading label="Cargando las colecciones" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && banners.length === 0 && <ListEmpty title="Todavía no hay colecciones">Creá la primera con «Nueva».</ListEmpty>}
            {banners.length > 0 && (
                <ul className="divide-y divide-white/[0.06]">
                    {banners.map((banner) => (
                        <ListRow
                            key={banner.id}
                            title={banner.title || 'Sin título'}
                            details={[banner.active ? `${active.indexOf(banner) + 1}.ª en la portada` : 'Apagada', banner.badge_primary_text]}
                            image={banner.background_image_url}
                            icon={<ImageIcon aria-hidden className="h-4 w-4" />}
                            fit="cover"
                            dimmed={!banner.active}
                            onOpen={() => setOpen({ draft: banner, productsOf: banner.id })}
                            openLabel={`Editar ${banner.title}`}
                        >
                            <Switch hideLabel label={`Mostrar ${banner.title} en la portada`} checked={banner.active} onChange={(value) => setActive(banner, value)} />
                        </ListRow>
                    ))}
                </ul>
            )}
        </section>
    );
}
