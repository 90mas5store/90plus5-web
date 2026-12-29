'use client';

import { useState } from 'react';
import { Crown, User } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import Pager from '@/components/admin/ui/Pager';
import SearchInput from '@/components/admin/ui/SearchInput';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { formatLempiras } from '@/lib/accounting/report';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import { LOYALTY } from '@/lib/config/loyalty';
import type { TopBuyer } from '@/lib/orders/loyalty';
import CustomerSheet from './CustomerSheet';
import { customerReward, shirtsLabel } from './labels';
import { useCustomers } from './useCustomers';

export default function CustomersScreen() {
    const { customers, state, load } = useCustomers();
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [open, setOpen] = useState<TopBuyer | null>(null);
    const found = pageOf(matchText(customers, query, ({ name, email, phone }) => [name, email, phone]), page);

    return (
        <section className={CARD}>
            <SectionHeader title="Clientes" count={state === 'ready' ? customers.length : undefined} description={`De más a menos compras. Cada ${LOYALTY.shirtsPerReward} camisas ganan un premio: un cupón de ${LOYALTY.rewardPct}%.`} />
            {state === 'loading' && <ListLoading label="Cargando clientes" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && (
                <>
                    <SearchInput
                        value={query}
                        onChange={(value) => {
                            setQuery(value);
                            setPage(1);
                        }}
                        placeholder="Buscar por nombre, correo o teléfono"
                        className="mb-2"
                    />
                    {found.totalCount === 0 && <ListEmpty title={query ? 'Nadie con esa búsqueda' : 'Todavía no hay clientes'} />}
                    <ul className="divide-y divide-white/[0.06]">
                        {found.rows.map((customer) => (
                            <ListRow
                                key={customer.email}
                                title={customer.name}
                                details={[shirtsLabel(customer.totalJerseys), customerReward(customer)]}
                                icon={customer.rewards > 0 ? <Crown aria-hidden className="h-4 w-4 text-primary" /> : <User aria-hidden className="h-4 w-4" />}
                                value={formatLempiras(customer.totalSpent)}
                                onOpen={() => setOpen(customer)}
                            />
                        ))}
                    </ul>
                    <Pager page={found.page} totalPages={found.totalPages} onChange={setPage} />
                </>
            )}
            {open && <CustomerSheet customer={open} onClose={() => setOpen(null)} />}
        </section>
    );
}
