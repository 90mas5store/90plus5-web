'use client';

import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useDebouncedCallback } from 'use-debounce';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import IconButton from '@/components/admin/ui/IconButton';
import SearchInput from '@/components/admin/ui/SearchInput';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { isCurrentStatus, normalizeOrderStatus, ORDER_STATUS_LABELS } from '@/lib/config/orderStatus';

const WAIT_MS = 300;

/** Buscar, y filtrar por estado exacto o fechas. Las etapas se eligen en sus pestañas. */
export default function OrderFilters() {
    const { get, set } = useUrlFilters();
    const [term, setTerm] = useState(get('q'));
    const [open, setOpen] = useState(false);
    const search = useDebouncedCallback((q: string) => set({ q: q.trim() }), WAIT_MS);

    const status = normalizeOrderStatus(get('status'));
    const exactStatus = isCurrentStatus(status) ? status : '';
    const start = get('startDate');
    const end = get('endDate');
    const filtered = !!(exactStatus || start || end);

    return (
        <div className="mb-2">
            <div className="flex items-center gap-1">
                <SearchInput
                    value={term}
                    onChange={(value) => {
                        setTerm(value);
                        search(value);
                    }}
                    placeholder="Buscar por cliente, teléfono o pedido"
                    className="min-w-0 flex-1"
                />
                <IconButton icon={SlidersHorizontal} label={open ? 'Cerrar filtros' : 'Filtrar por estado y fecha'} active={filtered || open} onClick={() => setOpen((value) => !value)} />
            </div>
            {open && (
                <div className="grid grid-cols-2 gap-3 pt-4 md:grid-cols-3">
                    <Field label="Estado" className="col-span-2 md:col-span-1">
                        {(id) => (
                            <select id={id} value={exactStatus} onChange={(event) => set({ status: event.target.value })} className={CONTROL}>
                                <option value="">Cualquiera</option>
                                {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        )}
                    </Field>
                    <Field label="Desde">{(id) => <input id={id} type="date" value={start} max={end || undefined} onChange={(event) => set({ startDate: event.target.value })} className={CONTROL} />}</Field>
                    <Field label="Hasta">{(id) => <input id={id} type="date" value={end} min={start || undefined} onChange={(event) => set({ endDate: event.target.value })} className={CONTROL} />}</Field>
                    {filtered && (
                        <button type="button" onClick={() => set({ status: null, startDate: null, endDate: null })} className={`${TEXT_BUTTON} col-span-full justify-self-start`}>
                            Quitar filtros
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
