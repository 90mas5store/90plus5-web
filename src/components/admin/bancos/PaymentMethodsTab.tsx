'use client';

import { Banknote, Building2, CreditCard, Plus } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Switch from '@/components/admin/ui/Switch';
import { HINT } from '@/components/admin/ui/styles';
import OrderButtons from './OrderButtons';
import PaymentMethodSheet from './PaymentMethodSheet';
import { METHOD_TYPES, type CardGateway, type PaymentMethodRecord } from './types';
import { usePaymentRows } from './usePaymentRows';

const ICONS: Partial<Record<PaymentMethodRecord['type'], typeof CreditCard>> = { transferencia: Building2, efectivo: Banknote };

const gatewayText = ({ configured, enabledByEnv, env }: CardGateway) => {
    if (!configured || !enabledByEnv) return 'El cobro con tarjeta todavía no está conectado en el servidor.';
    return env === 'production' ? 'El cobro con tarjeta está conectado.' : 'El cobro con tarjeta está en modo de prueba: no cobra de verdad.';
};

/** Lo que el cliente puede elegir al pagar. */
export default function PaymentMethodsTab() {
    const methods = usePaymentRows('method');
    const { rows, state, cardGateway, editing, removing } = methods;

    const add = () =>
        methods.setEditing({
            id: '',
            code: `metodo_${Date.now()}`,
            name: '',
            description: '',
            type: 'tarjeta',
            active: true,
            is_coming_soon: true,
            sort_order: rows.length + 1,
        });

    return (
        <section className={CARD}>
            <SectionHeader title="Formas de pago" count={state === 'ready' ? rows.length : undefined} description="Salen en este orden al finalizar la compra y al pagar un saldo.">
                {state === 'ready' && (
                    <button type="button" onClick={add} className={`${PRIMARY} min-h-11`}>
                        <Plus aria-hidden className="h-4 w-4" />
                        Nueva
                    </button>
                )}
            </SectionHeader>
            {state === 'loading' && <ListLoading label="Cargando las formas de pago" />}
            {state === 'failed' && <LoadFailed onRetry={methods.load} />}
            {state === 'ready' && rows.length === 0 && <ListEmpty title="Todavía no hay formas de pago">Sin una, nadie puede terminar un pedido.</ListEmpty>}
            {state === 'ready' && rows.length > 0 && (
                <ul className="divide-y divide-white/[0.06]">
                    {rows.map((method, index) => {
                        const Icon = ICONS[method.type] ?? CreditCard;
                        return (
                            <ListRow
                                key={method.id}
                                title={method.name}
                                details={[
                                    !method.active ? 'Apagada' : method.is_coming_soon && 'Próximamente',
                                    METHOD_TYPES.find(({ value }) => value === method.type)?.label,
                                ]}
                                icon={<Icon aria-hidden className="h-5 w-5" />}
                                dimmed={!method.active}
                                onOpen={() => methods.setEditing(method)}
                                openLabel={`Editar ${method.name}`}
                            >
                                <OrderButtons name={method.name} index={index} total={rows.length} onMove={methods.move} />
                                <Switch
                                    hideLabel
                                    label={`${method.name} encendida`}
                                    checked={method.active}
                                    onChange={(active) => methods.toggle(method, { active }, active ? 'Forma de pago encendida' : 'Forma de pago apagada')}
                                />
                            </ListRow>
                        );
                    })}
                </ul>
            )}
            {state === 'ready' && cardGateway && <p className={`mt-4 border-t border-white/[0.06] pt-4 ${HINT}`}>{gatewayText(cardGateway)}</p>}

            {editing && (
                <PaymentMethodSheet
                    method={editing}
                    saving={methods.saving}
                    onChange={methods.edit}
                    onSave={() => methods.save('Forma de pago guardada')}
                    onDelete={() => methods.setRemoving(editing)}
                    onClose={() => methods.setEditing(null)}
                />
            )}
            <ConfirmDialog
                open={removing !== null}
                title="¿Borrar esta forma de pago?"
                message={`«${removing?.name}» no se puede recuperar. Si solo querés que no salga por un tiempo, apagala.`}
                confirmLabel="Borrar"
                onConfirm={() => methods.remove('Forma de pago borrada')}
                onCancel={() => methods.setRemoving(null)}
            />
        </section>
    );
}
