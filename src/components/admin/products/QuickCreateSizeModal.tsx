'use client';

import { useState } from 'react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import QuickPicks from '@/components/admin/ui/QuickPicks';
import Segmented from '@/components/admin/ui/Segmented';
import { LABEL } from '@/components/admin/ui/styles';
import useToastMessage from '@/hooks/useToastMessage';
import { isShoeCategory } from '@/lib/products/editor/sizeOptions';
import { createClient } from '@/lib/supabase/client';
import type { AdminSize, CatalogItem } from '@/types/adminProduct';

interface QuickCreateSizeModalProps {
    categories?: CatalogItem[];
    /** Público del producto que se está editando. */
    defaultGender?: string;
    /** El producto es calzado: la talla nueva también. */
    isShoe?: boolean;
    onClose: () => void;
    onCreated: (size: AdminSize) => void;
}

const KINDS = [
    { value: 'clothing', label: 'Ropa', common: ['3XL', '4XL', '5XL', 'Unitalla'] },
    { value: 'shoes', label: 'Calzado', common: ['35 EU', '36 EU', '41 EU', '42 EU', '43 EU', '44 EU'] },
    { value: 'accessories', label: 'Accesorio', common: ['Unitalla', 'Estándar', 'S/M', 'L/XL'] },
] as const;
type Kind = (typeof KINDS)[number]['value'];

/** `sizes.gender`: vacío vale para hombre y mujer. */
const WEARERS = [
    { value: '', label: 'Adultos' },
    { value: 'man', label: 'Hombre' },
    { value: 'woman', label: 'Mujer' },
    { value: 'kid', label: 'Niños' },
];
const LAST = 99;

export default function QuickCreateSizeModal({ categories = [], defaultGender = '', isShoe = false, onClose, onCreated }: QuickCreateSizeModalProps) {
    const [supabase] = useState(createClient);
    const toast = useToastMessage();
    const [kind, setKind] = useState<Kind>(isShoe ? 'shoes' : 'clothing');
    const [gender, setGender] = useState(defaultGender);
    const [label, setLabel] = useState('');
    const [cost, setCost] = useState(0);
    const [saving, setSaving] = useState(false);

    const save = async () => {
        setSaving(true);
        const { data, error } = await supabase
            .from('sizes')
            .insert({
                label: label.trim(),
                gender: gender || null,
                category_id: (kind === 'shoes' && categories.find(isShoeCategory)?.id) || null,
                additional_cost: cost,
                active: true,
                sort_order: LAST,
            })
            .select('id, label, category_id, gender, additional_cost, sort_order, active')
            .single();
        setSaving(false);
        if (error || !data) {
            console.error('[crear talla]', error);
            toast.error('No se pudo crear la talla. Revisá que no exista ya.');
            return;
        }
        toast.success('Talla creada');
        onCreated(data);
        onClose();
    };

    return (
        <FormSheet title="Nueva talla" submitLabel="Crear" saving={saving} disabled={!label.trim()} onSubmit={() => void save()} onClose={onClose}>
            <div className="space-y-1.5">
                <p className={LABEL}>Tipo</p>
                <Segmented label="Tipo" options={KINDS} value={kind} onChange={(next) => setKind(next)} />
            </div>
            <div className="space-y-1.5">
                <p className={LABEL}>Para quién</p>
                <Segmented label="Para quién" options={WEARERS} value={gender} onChange={setGender} />
            </div>
            <Field label="Talla" className="half">
                {(id) => <input id={id} type="text" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Ej: 3XL" className={CONTROL} />}
            </Field>
            <Field label="Costo extra" className="half">
                {(id) => <MoneyInput id={id} value={cost} onChange={setCost} />}
            </Field>
            <QuickPicks
                label="Tallas comunes"
                items={KINDS.find(({ value }) => value === kind).common.map((common) => ({ label: common, active: label === common, onPick: () => setLabel(common) }))}
            />
        </FormSheet>
    );
}
