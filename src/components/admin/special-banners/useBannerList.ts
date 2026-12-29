import { useState } from 'react';
import toast from 'react-hot-toast';
import { recordAdminActivityAction } from '@/app/admin/activity-actions';
import { useLoaded } from '@/hooks/useLoaded';
import { usePublishChanges } from '@/hooks/usePublishChanges';
import { ADMIN_LOG } from '@/lib/config/adminLog';
import { createClient } from '@/lib/supabase/client';
import type { SpecialBanner } from './types';

/** Separación entre una colección y la siguiente, para poder meter otra en medio. */
const ORDER_STEP = 10;

async function loadBanners(): Promise<SpecialBanner[]> {
    const { data, error } = await createClient().from('special_banners').select('*').order('sort_order', { ascending: true });
    if (error) throw error;
    return data;
}

export function useBannerList() {
    const [supabase] = useState(createClient);
    const publish = usePublishChanges();
    const { data, setData: setBanners, state, load } = useLoaded(loadBanners);
    const banners = data ?? [];

    const setActive = async ({ id }: SpecialBanner, active: boolean) => {
        const mark = (value: boolean) => setBanners((prev) => prev.map((banner) => (banner.id === id ? { ...banner, active: value } : banner)));
        mark(active);
        const { error } = await supabase.from('special_banners').update({ active }).eq('id', id);
        if (error) {
            mark(!active);
            toast.error('No se pudo cambiar. Probá de nuevo.');
            return;
        }
        await publish();
    };

    const remove = async ({ id, title }: SpecialBanner) => {
        const { error } = await supabase.from('special_banners').delete().eq('id', id);
        if (error) {
            toast.error('No se pudo borrar. Probá de nuevo.');
            return false;
        }
        setBanners((prev) => prev.filter((banner) => banner.id !== id));
        toast.success('Colección borrada');
        void recordAdminActivityAction(ADMIN_LOG.bannerDeleted, { Banner: title.slice(0, 300) });
        await publish();
        return true;
    };

    return {
        banners,
        state,
        nextOrder: Math.max(0, ...banners.map(({ sort_order }) => sort_order)) + ORDER_STEP,
        load,
        setActive,
        remove,
    };
}
