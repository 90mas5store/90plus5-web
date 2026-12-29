'use client';

import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { INPUT, PRIMARY } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import PickerSheet from '@/components/admin/ui/PickerSheet';
import Sheet from '@/components/admin/ui/Sheet';
import { currentPeriod, isValidPeriod, periodLabel, shiftPeriod, type Period, type PeriodUnit } from '@/lib/accounting/period';

interface PeriodPickerProps {
    period: Period;
    today: string;
    onChange: (period: Period) => void;
}

const OPTIONS: { id: PeriodUnit; name: string }[] = [
    { id: 'day', name: 'Hoy' },
    { id: 'week', name: 'Últimos 7 días' },
    { id: 'month', name: 'Este mes' },
    { id: 'year', name: 'Este año' },
    { id: 'custom', name: 'Elegir fechas' },
];
const ARROW =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-300 hover:bg-white/10 hover:text-white active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none';

/** ‹ Este mes ›: las flechas corren el mismo tramo; el nombre abre las demás opciones. */
export default function PeriodPicker({ period, today, onChange }: PeriodPickerProps) {
    const [open, setOpen] = useState<'options' | 'dates' | null>(null);
    const close = () => setOpen(null);

    return (
        <div className="flex items-center justify-between gap-1">
            <button type="button" aria-label="Período anterior" onClick={() => onChange(shiftPeriod(period, -1))} className={ARROW}>
                <ChevronLeft className="h-5 w-5" />
            </button>
            <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpen('options')}
                className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-xl px-2 text-sm sm:text-base font-extrabold text-white"
            >
                <span className="truncate">{periodLabel(period, today)}</span>
                <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-neutral-400" />
            </button>
            <button
                type="button"
                aria-label="Período siguiente"
                disabled={period.end >= today}
                onClick={() => onChange(shiftPeriod(period, 1))}
                className={ARROW}
            >
                <ChevronRight className="h-5 w-5" />
            </button>

            {open === 'options' && (
                <PickerSheet
                    title="¿Qué fechas querés ver?"
                    items={OPTIONS}
                    selected={new Set([period.unit])}
                    onClose={close}
                    onPick={(id) => {
                        const unit = id as PeriodUnit;
                        if (unit === 'custom') return setOpen('dates');
                        onChange(currentPeriod(unit, today));
                        close();
                    }}
                />
            )}
            {open === 'dates' && <DatesSheet period={period} today={today} onChange={onChange} onClose={close} />}
        </div>
    );
}

function DatesSheet({ period, today, onChange, onClose }: PeriodPickerProps & { onClose: () => void }) {
    const [dates, setDates] = useState({ start: period.start, end: period.end > today ? today : period.end });
    const valid = isValidPeriod(dates);
    return (
        <Sheet
            title="Elegir fechas"
            onClose={onClose}
            footer={
                <button
                    type="button"
                    disabled={!valid}
                    onClick={() => {
                        onChange({ unit: 'custom', ...dates });
                        onClose();
                    }}
                    className={`${PRIMARY} min-h-11 w-full`}
                >
                    Ver estas fechas
                </button>
            }
        >
            <div className="grid grid-cols-2 gap-3 px-5 py-2">
                {(['start', 'end'] as const).map((key) => (
                    <Field key={key} label={key === 'start' ? 'Desde' : 'Hasta'}>
                        {(id) => (
                            <input
                                id={id}
                                type="date"
                                max={today}
                                value={dates[key]}
                                onChange={(event) => setDates({ ...dates, [key]: event.target.value })}
                                className={`${INPUT} min-h-11 !px-2.5 !text-base sm:!text-sm [color-scheme:dark]`}
                            />
                        )}
                    </Field>
                ))}
            </div>
        </Sheet>
    );
}
