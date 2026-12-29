'use client';

import { Settings } from 'lucide-react';
import ActivityLog from '@/components/admin/activity/ActivityLog';
import AdminUsersScreen from '@/components/admin/security/AdminUsersScreen';
import TwoFactorSettings from '@/components/admin/security/TwoFactorSettings';
import ExchangeRateScreen from '@/components/admin/settings/ExchangeRateScreen';
import TrashScreen from '@/components/admin/settings/TrashScreen';
import { SETTINGS_TABS } from '@/components/admin/nav/pageTabs';
import TabbedPage from '@/components/admin/ui/TabbedPage';
import { withViews } from '@/components/admin/ui/withViews';

const TABS = withViews(SETTINGS_TABS, {
    admins: AdminUsersScreen,
    security: TwoFactorSettings,
    activity: ActivityLog,
    'tasa-cambio': ExchangeRateScreen,
    trash: TrashScreen,
});

export default function SettingsPage() {
    return <TabbedPage icon={Settings} title="Configuración" description="Quién entra al panel, qué cambió y qué se puede recuperar." tabs={TABS} />;
}
