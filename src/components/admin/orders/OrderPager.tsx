'use client';

import Pager from '@/components/admin/ui/Pager';
import { useUrlFilters } from '@/hooks/useUrlFilters';

export default function OrderPager({ page, totalPages }: { page: number; totalPages: number }) {
    const { set } = useUrlFilters();
    return <Pager page={page} totalPages={totalPages} onChange={(next) => set({ page: next > 1 ? String(next) : null })} />;
}
