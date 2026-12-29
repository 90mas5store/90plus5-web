'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CARD } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import Pager from '@/components/admin/ui/Pager';
import SearchInput from '@/components/admin/ui/SearchInput';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { useLoaded } from '@/hooks/useLoaded';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { DiscountUse } from './types';

const LIMIT = 1000;

async function loadUses(): Promise<DiscountUse[]> {
    const { data, error } = await createClient()
        .from('discount_code_usage')
        .select('id, order_id, customer_email, discount_amount, created_at, discount_codes(code, discount_pct)')
        .order('created_at', { ascending: false })
        .limit(LIMIT);
    if (error) throw error;
    return data as unknown as DiscountUse[];
}

/** En qué pedidos se usó cada cupón y cuánto se descontó. */
export default function UsesTab() {
    const router = useRouter();
    const { data, state, load } = useLoaded(loadUses);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    const uses = data ?? [];

    const matches = matchText(uses, search, (use) => [use.discount_codes?.code, use.customer_email, use.order_id]);
    const list = pageOf(matches, page);
    const total = matches.reduce((sum, use) => sum + Number(use.discount_amount), 0);

    return (
        <section className={CARD}>
            <SectionHeader title="Usos" count={state === 'ready' ? list.totalCount : undefined} description={total > 0 && `${formatCurrency(total)} descontados en total.`} />
            {state === 'loading' && <ListLoading label="Cargando los usos" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && uses.length === 0 && <ListEmpty title="Todavía nadie usó un cupón" />}
            {uses.length > 0 && (
                <>
                    <SearchInput value={search} onChange={setSearch} placeholder="Buscar por cupón, correo o pedido" />
                    {matches.length === 0 && <ListEmpty title="No hay resultados">Probá con otra búsqueda.</ListEmpty>}
                    <ul className="mt-2 divide-y divide-white/[0.06]">
                        {list.rows.map((use) => (
                            <ListRow
                                key={use.id}
                                title={use.discount_codes ? `${use.discount_codes.code} · ${use.discount_codes.discount_pct}%` : 'Cupón borrado'}
                                details={[`Pedido #${use.order_id.slice(0, 8).toUpperCase()}`, use.customer_email, formatDate(use.created_at, false)]}
                                value={`− ${formatCurrency(Number(use.discount_amount))}`}
                                onOpen={() => router.push(`/admin/orders/${use.order_id}`)}
                            />
                        ))}
                    </ul>
                    <Pager page={list.page} totalPages={list.totalPages} onChange={setPage} />
                </>
            )}
        </section>
    );
}
