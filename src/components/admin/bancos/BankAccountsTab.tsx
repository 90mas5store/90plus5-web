'use client';

import { Building2, Plus } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Switch from '@/components/admin/ui/Switch';
import BankAccountSheet from './BankAccountSheet';
import OrderButtons from './OrderButtons';
import { BANK_LOGOS } from './types';
import { usePaymentRows } from './usePaymentRows';

/** Las cuentas a las que transfiere el cliente. */
export default function BankAccountsTab() {
    const banks = usePaymentRows('bank');
    const { rows, state, editing, removing } = banks;

    const add = () =>
        banks.setEditing({
            id: '',
            slug: '',
            banco: '',
            titular: rows[0]?.titular ?? '',
            numero: '',
            tipo: 'Cuenta de Ahorros',
            logo: BANK_LOGOS[0].value,
            activo: true,
            orden: rows.length + 1,
        });

    return (
        <section className={CARD}>
            <SectionHeader title="Cuentas de banco" count={state === 'ready' ? rows.length : undefined} description="El cliente las ve al elegir transferencia y en el correo de su pedido.">
                {state === 'ready' && (
                    <button type="button" onClick={add} className={`${PRIMARY} min-h-11`}>
                        <Plus aria-hidden className="h-4 w-4" />
                        Nueva
                    </button>
                )}
            </SectionHeader>
            {state === 'loading' && <ListLoading label="Cargando las cuentas" />}
            {state === 'failed' && <LoadFailed onRetry={banks.load} />}
            {state === 'ready' && rows.length === 0 && <ListEmpty title="Todavía no hay cuentas">Agregá una para recibir transferencias.</ListEmpty>}
            {state === 'ready' && rows.length > 0 && (
                <ul className="divide-y divide-white/[0.06]">
                    {rows.map((bank, index) => (
                        <ListRow
                            key={bank.id}
                            title={bank.banco}
                            details={[!bank.activo && 'Apagada', bank.numero, bank.tipo, bank.titular]}
                            image={bank.logo}
                            icon={<Building2 aria-hidden className="h-5 w-5" />}
                            dimmed={!bank.activo}
                            onOpen={() => banks.setEditing(bank)}
                            openLabel={`Editar ${bank.banco}`}
                        >
                            <OrderButtons name={bank.banco} index={index} total={rows.length} onMove={banks.move} />
                            <Switch
                                hideLabel
                                label={`${bank.banco} encendida`}
                                checked={bank.activo}
                                onChange={(activo) => banks.toggle(bank, { activo }, activo ? 'Cuenta encendida' : 'Cuenta apagada')}
                            />
                        </ListRow>
                    ))}
                </ul>
            )}

            {editing && (
                <BankAccountSheet
                    bank={editing}
                    saving={banks.saving}
                    onChange={banks.edit}
                    onSave={() => banks.save('Cuenta guardada')}
                    onDelete={() => banks.setRemoving(editing)}
                    onClose={() => banks.setEditing(null)}
                />
            )}
            <ConfirmDialog
                open={removing !== null}
                title="¿Borrar esta cuenta?"
                message={`La cuenta de ${removing?.banco} no se puede recuperar. Si solo querés que no salga por un tiempo, apagala.`}
                confirmLabel="Borrar"
                onConfirm={() => banks.remove('Cuenta borrada')}
                onCancel={() => banks.setRemoving(null)}
            />
        </section>
    );
}
