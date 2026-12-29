'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { CARD, CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormFooter from '@/components/admin/ui/FormFooter';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { useSettingsForm } from '@/hooks/useSettingsForm';

const EXAMPLE = '1200';

/** Cuántos lempiras vale un dólar, con una cuenta para probarlo. */
export default function ExchangeRateScreen() {
    const { form: rate, setForm: setRate, state, saving, updatedAt, load, save } = useSettingsForm<string>({
        endpoint: '/api/admin/settings/exchange-rate',
        initial: '',
        read: (data) => String(data.rate),
        saved: 'Tasa guardada',
    });
    const [lempiras, setLempiras] = useState(EXAMPLE);
    const value = Number(rate);
    const dollars = value > 0 ? (Number(lempiras) || 0) / value : 0;

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!(value > 0)) {
            toast.error('Escribí una tasa mayor que cero');
            return;
        }
        save({ rate: value });
    };

    return (
        <section className={CARD}>
            <SectionHeader title="Dólar" description="Cuántos lempiras vale un dólar. Hoy la tienda cobra solo en lempiras, así que ningún cobro la usa todavía." />
            {state === 'loading' && <ListLoading label="Cargando la tasa" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && (
                <form onSubmit={submit} className="grid gap-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Lempiras por dólar">
                            {(id) => <input id={id} type="number" inputMode="decimal" step="0.01" min="1" value={rate} onChange={(event) => setRate(event.target.value)} className={CONTROL} />}
                        </Field>
                        <Field label="Probá con un precio en lempiras" hint={`Son $${dollars.toFixed(2)} con esta tasa.`}>
                            {(id) => <input id={id} type="number" inputMode="decimal" min="0" value={lempiras} onChange={(event) => setLempiras(event.target.value)} className={CONTROL} />}
                        </Field>
                    </div>
                    <FormFooter saving={saving} updatedAt={updatedAt} />
                </form>
            )}
        </section>
    );
}
