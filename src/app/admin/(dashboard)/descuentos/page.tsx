'use client';

import { Tag } from 'lucide-react';
import CodesTab from '@/components/admin/descuentos/CodesTab';
import UsesTab from '@/components/admin/descuentos/UsesTab';
import { DISCOUNT_TABS } from '@/components/admin/nav/pageTabs';
import TabbedPage from '@/components/admin/ui/TabbedPage';
import { withViews } from '@/components/admin/ui/withViews';

const TABS = withViews(DISCOUNT_TABS, {
    cupones: CodesTab,
    usos: UsesTab,
});

export default function DiscountsPage() {
    return <TabbedPage icon={Tag} title="Descuentos" description="Cupones que el cliente escribe al finalizar la compra." tabs={TABS} />;
}
