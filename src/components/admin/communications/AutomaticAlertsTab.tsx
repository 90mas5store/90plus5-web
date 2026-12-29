'use client';

import { CARD } from '@/components/admin/surfaces';
import FormFooter from '@/components/admin/ui/FormFooter';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { useSettingsForm } from '@/hooks/useSettingsForm';
import { ALERT_KINDS, isReady, type AlertKind, type AlertModel, type CustomerAlertsSettings } from '@/lib/config/customerAlerts';
import AlertEditor from './AlertEditor';
import MissingSetup from './MissingSetup';
import type { AlertsData } from './alertTexts';

export default function AutomaticAlertsTab() {
    const { form, setForm, state, saving, load, save } = useSettingsForm<AlertsData | null>({
        endpoint: '/api/admin/settings/customer-alerts',
        initial: null,
        read: (data) => data,
        saved: 'Avisos guardados',
    });

    if (!form || state !== 'ready') {
        return <section className={CARD}>{state === 'failed' ? <LoadFailed onRetry={load} /> : <ListLoading label="Cargando avisos" />}</section>;
    }
    const { settings, readiness, samples, stats } = form;
    const ready = isReady(readiness);

    const update = (kind: AlertKind, change: Partial<CustomerAlertsSettings[AlertKind]>) =>
        setForm((current) => ({ ...current, settings: { ...current.settings, [kind]: { ...current.settings[kind], ...change } } }));
    const chooseClosing = (closingChosen: AlertModel[]) => {
        setForm((current) => ({ ...current, samples: { ...current.samples, closingChosen } }));
        update('closing', { productIds: closingChosen.map(({ id }) => id) });
    };

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                void save(settings);
            }}
            className={CARD}
        >
            <SectionHeader title="Avisos que el cliente pide" description="Salen solos una vez al día, cerca de las 10 de la mañana, y solo a quien los pidió." />
            {!ready && <MissingSetup readiness={readiness} />}
            <div className="divide-y divide-white/[0.06]">
                {ALERT_KINDS.map((kind) => (
                    <AlertEditor
                        key={kind}
                        kind={kind}
                        settings={settings}
                        samples={samples}
                        stats={stats?.[kind]}
                        // Sin lo que falta no se puede encender, pero sí apagar
                        canToggle={ready || settings[kind].enabled}
                        onChange={(change) => update(kind, change)}
                        onChooseClosing={chooseClosing}
                    />
                ))}
            </div>
            <FormFooter saving={saving} submitLabel="Guardar avisos" />
        </form>
    );
}
