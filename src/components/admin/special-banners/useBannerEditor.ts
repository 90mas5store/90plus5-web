import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { recordAdminActivityAction } from '@/app/admin/activity-actions';
import { usePublishChanges } from '@/hooks/usePublishChanges';
import { COLLECTION_PRODUCT_FIELDS, toCollectionProduct, type CollectionProduct } from '@/lib/admin/collectionProducts';
import { ADMIN_LOG } from '@/lib/config/adminLog';
import { createClient } from '@/lib/supabase/client';
import { collectionPath, generateSlug, type SpecialBanner } from './types';

const SLUG_TAKEN = '23505';

interface BannerEditorOptions {
    draft: Partial<SpecialBanner>;
    /** De qué colección se toman las camisas: la misma, o la original al duplicar. */
    productsOf?: string;
    onSaved: () => void;
}

const idsOf = (products: CollectionProduct[] | null) => (products ?? []).map(({ id }) => id).join();

export function useBannerEditor({ draft, productsOf, onSaved }: BannerEditorOptions) {
    const [supabase] = useState(createClient);
    const publish = usePublishChanges();
    const [banner, setBanner] = useState(draft);
    const [saved, setSaved] = useState(draft.id ? draft : null);
    /** Vacío mientras no se sepa qué camisas tiene: así no se guarda una lista en blanco encima. */
    const [products, setProducts] = useState<CollectionProduct[] | null>(productsOf ? null : []);
    const [savedProducts, setSavedProducts] = useState('');
    const [hasFailed, setHasFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    const loadProducts = useCallback(async () => {
        if (!productsOf) return;
        setHasFailed(false);
        const { data, error } = await supabase
            .from('special_banner_products')
            .select(`sort_order, products ( ${COLLECTION_PRODUCT_FIELDS} )`)
            .eq('banner_id', productsOf)
            .order('sort_order', { ascending: true });
        if (error) {
            console.error('No se pudieron cargar las camisas de la colección:', error);
            setHasFailed(true);
            return;
        }
        const loaded = data.filter((row) => row.products).map((row) => toCollectionProduct(row.products));
        setProducts(loaded);
        if (draft.id) setSavedProducts(idsOf(loaded));
    }, [supabase, productsOf, draft.id]);

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    const productsChanged = products !== null && idsOf(products) !== savedProducts;
    const isDirty = productsChanged || banner !== saved;

    /** Primero pone las que van y después quita las que sobran: si algo falla, la colección nunca queda vacía. */
    const saveProducts = async (bannerId: string, chosen: CollectionProduct[]) => {
        const table = () => supabase.from('special_banner_products');
        if (chosen.length > 0) {
            const rows = chosen.map(({ id }, index) => ({ banner_id: bannerId, product_id: id, sort_order: index + 1 }));
            const { error } = await table().upsert(rows, { onConflict: 'banner_id,product_id' });
            if (error) throw error;
        }
        const leftovers = table().delete().eq('banner_id', bannerId);
        const { error } = await (chosen.length > 0 ? leftovers.not('product_id', 'in', `(${idsOf(chosen)})`) : leftovers);
        if (error) throw error;
    };

    const save = async () => {
        const title = banner.title?.trim();
        if (!title) {
            toast.error('Escribí el título');
            return;
        }
        setSaving(true);
        const slug = banner.slug?.trim() || generateSlug(title);
        const payload = { ...banner, slug, link_url: banner.link_url?.trim() || (slug ? collectionPath(slug) : '/catalogo') };
        try {
            const query = banner.id
                ? supabase.from('special_banners').update(payload).eq('id', banner.id)
                : supabase.from('special_banners').insert([payload]);
            const { data, error } = await query.select('*').single();
            if (error) throw error;
            const isNew = !banner.id;
            setBanner(data);
            setSaved(data);
            void recordAdminActivityAction(isNew ? ADMIN_LOG.bannerCreated : ADMIN_LOG.bannerUpdated, { Banner: title.slice(0, 300) });

            if (products && productsChanged) {
                try {
                    await saveProducts(data.id, products);
                    setSavedProducts(idsOf(products));
                } catch (cause) {
                    console.error('No se pudieron guardar las camisas de la colección:', cause);
                    toast.error('Los textos se guardaron, pero las camisas no. Probá guardar de nuevo.');
                    onSaved();
                    return;
                }
            }
            toast.success(isNew ? 'Colección creada' : 'Colección guardada');
            onSaved();
            await publish();
        } catch (cause) {
            const isTaken = (cause as { code?: string })?.code === SLUG_TAKEN;
            if (!isTaken) console.error('No se pudo guardar la colección:', cause);
            toast.error(isTaken ? `Ya hay otra colección con la dirección «${slug}». Cambiala en Dirección y orden.` : 'No se pudo guardar. Probá de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    return { banner, setBanner, products, setProducts, hasFailed, loadProducts, isDirty, saving, save };
}

export type BannerEditorState = ReturnType<typeof useBannerEditor>;
