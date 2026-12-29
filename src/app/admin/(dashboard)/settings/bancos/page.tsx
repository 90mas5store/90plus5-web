'use client';

import { CreditCard } from 'lucide-react';
import BankAccountsTab from '@/components/admin/bancos/BankAccountsTab';
import OrderPolicyTab from '@/components/admin/bancos/OrderPolicyTab';
import PaymentMethodsTab from '@/components/admin/bancos/PaymentMethodsTab';
import { PAYMENT_TABS } from '@/components/admin/nav/pageTabs';
import TabbedPage from '@/components/admin/ui/TabbedPage';
import { withViews } from '@/components/admin/ui/withViews';

const TABS = withViews(PAYMENT_TABS, {
    pagos: PaymentMethodsTab,
    cuentas: BankAccountsTab,
    pedidos: OrderPolicyTab,
});

export default function PaymentSettingsPage() {
    return <TabbedPage icon={CreditCard} title="Cuentas y pagos" description="Cómo te pagan, a qué cuentas, y las reglas de anticipo, plazo y envío." tabs={TABS} />;
}
