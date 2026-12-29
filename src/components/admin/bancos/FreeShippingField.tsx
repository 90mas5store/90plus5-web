'use client';

import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { HINT, LABEL } from '@/components/admin/ui/styles';
import { getShippingZones } from '@/lib/api';
import type { OrderPolicy } from '@/lib/config/orderPolicy';
import type { ShippingZone } from '@/lib/types';

type Zones = OrderPolicy['freeShippingZones'];

/** Los municipios que no pagan envío. */
export default function FreeShippingField({ value, onChange }: { value: Zones; onChange: (zones: Zones) => void }) {
    const [zones, setZones] = useState<ShippingZone[]>([]);
    const [department, setDepartment] = useState('');

    useEffect(() => {
        getShippingZones().then(setZones).catch(() => setZones([]));
    }, []);

    const departments = useMemo(() => Array.from(new Set(zones.map((zone) => zone.department))).sort(), [zones]);
    const isFree = (municipality: string) => value.some((zone) => zone.department === department && zone.municipality === municipality);
    const available = zones.filter((zone) => zone.department === department && !isFree(zone.municipality));

    return (
        <fieldset className="border-t border-white/[0.06] pt-5">
            <legend className="sr-only">Municipios con envío gratis</legend>
            <p className={LABEL}>Envío gratis en</p>
            {value.length === 0 ? (
                <p className={`mt-1.5 ${HINT}`}>Ningún municipio: todos los pedidos pagan envío.</p>
            ) : (
                <ul className="divide-y divide-white/[0.06]">
                    {value.map((zone) => (
                        <ListRow key={`${zone.department}-${zone.municipality}`} title={zone.municipality} details={[zone.department]}>
                            <IconButton danger icon={X} label={`Quitar ${zone.municipality}`} onClick={() => onChange(value.filter((item) => item !== zone))} />
                        </ListRow>
                    ))}
                </ul>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
                <select aria-label="Departamento" value={department} onChange={(event) => setDepartment(event.target.value)} className={CONTROL}>
                    <option value="">Departamento</option>
                    {departments.map((name) => (
                        <option key={name} value={name}>
                            {name}
                        </option>
                    ))}
                </select>
                <select
                    aria-label="Municipio que tendrá envío gratis"
                    value=""
                    disabled={!department}
                    onChange={(event) => onChange([...value, { department, municipality: event.target.value }])}
                    className={`${CONTROL} disabled:opacity-50`}
                >
                    <option value="">Agregar municipio</option>
                    {available.map((zone) => (
                        <option key={zone.id} value={zone.municipality}>
                            {zone.municipality}
                        </option>
                    ))}
                </select>
            </div>
        </fieldset>
    );
}
