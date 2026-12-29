import Image from 'next/image';
import { Trash2 } from 'lucide-react';
import LogoUpload from '@/components/admin/LogoUpload';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import IconButton from '@/components/admin/ui/IconButton';
import Switch from '@/components/admin/ui/Switch';
import { LABEL } from '@/components/admin/ui/styles';
import { BANK_LOGOS, type BankAccountRecord } from './types';

interface BankAccountSheetProps {
    bank: BankAccountRecord;
    saving: boolean;
    onChange: (change: Partial<BankAccountRecord>) => void;
    onSave: () => void;
    onDelete: () => void;
    onClose: () => void;
}

export default function BankAccountSheet({ bank, saving, onChange, onSave, onDelete, onClose }: BankAccountSheetProps) {
    const complete = [bank.banco, bank.numero, bank.titular, bank.tipo].every((value) => value?.trim());
    return (
        <FormSheet
            title={bank.id ? 'Editar cuenta' : 'Nueva cuenta'}
            submitLabel="Guardar"
            saving={saving}
            disabled={!complete}
            onSubmit={onSave}
            onClose={onClose}
            secondary={bank.id && <IconButton danger icon={Trash2} label="Borrar cuenta" onClick={onDelete} />}
        >
            <Field label="Banco">
                {(id) => <input id={id} value={bank.banco} onChange={(event) => onChange({ banco: event.target.value })} className={CONTROL} />}
            </Field>
            <Field label="Número de cuenta" hint="Sin espacios ni guiones. Revisalo dos veces: acá transfiere el cliente.">
                {(id) => <input id={id} inputMode="numeric" autoComplete="off" value={bank.numero} onChange={(event) => onChange({ numero: event.target.value })} className={`${CONTROL} font-mono`} />}
            </Field>
            <Field label="A nombre de">
                {(id) => <input id={id} value={bank.titular} onChange={(event) => onChange({ titular: event.target.value })} placeholder="Como aparece en el banco" className={CONTROL} />}
            </Field>
            <Field label="Tipo de cuenta">
                {(id) => <input id={id} value={bank.tipo} onChange={(event) => onChange({ tipo: event.target.value })} className={CONTROL} />}
            </Field>
            <div>
                <p className={LABEL}>Logo</p>
                <div role="group" aria-label="Logos listos" className="mt-1.5 grid grid-cols-4 gap-1">
                    {BANK_LOGOS.map(({ label, value }) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={bank.logo === value}
                            onClick={() => onChange({ logo: value })}
                            className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-[11px] leading-tight transition-colors ${bank.logo === value ? 'bg-white/10 font-bold text-white ring-1 ring-white/40' : 'text-neutral-400 hover:bg-white/5'}`}
                        >
                            <Image src={value} alt="" width={32} height={32} className="h-8 w-8 object-contain" />
                            {label}
                        </button>
                    ))}
                </div>
            </div>
            <LogoUpload value={bank.logo ?? ''} onChange={(logo) => onChange({ logo })} folder="general" label="O subí otro" description="PNG con fondo transparente, o SVG." />
            <Switch label="Se ve en la tienda" checked={bank.activo} onChange={(activo) => onChange({ activo })} />
        </FormSheet>
    );
}
