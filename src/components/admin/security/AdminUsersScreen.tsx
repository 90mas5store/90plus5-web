'use client';

import { useState } from 'react';
import { Plus, UserMinus, UserRound } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { formatDate } from '@/lib/utils';
import NewAdminSheet, { ROLES } from './NewAdminSheet';
import { useAdminUsers, type AdminUser } from './useAdminUsers';

/** Quién puede entrar al panel. */
export default function AdminUsersScreen() {
    const { admins, state, saving, load, add, remove } = useAdminUsers();
    const [adding, setAdding] = useState(false);
    const [removing, setRemoving] = useState<AdminUser | null>(null);

    return (
        <section className={CARD}>
            <SectionHeader title="Accesos" count={state === 'ready' ? admins.length : undefined} description="Solo estas personas pueden entrar al panel.">
                <button type="button" onClick={() => setAdding(true)} className={`${PRIMARY} min-h-11`}>
                    <Plus aria-hidden className="h-4 w-4" />
                    Dar acceso
                </button>
            </SectionHeader>
            {state === 'loading' && <ListLoading label="Cargando los accesos" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && (
                <ul className="divide-y divide-white/[0.06]">
                    {admins.map((admin) => (
                        <ListRow
                            key={admin.id}
                            title={<span className="[overflow-wrap:anywhere]">{admin.email}</span>}
                            details={[ROLES.find(({ value }) => value === (admin.role ?? 'admin'))?.label, `Desde el ${formatDate(admin.created_at, false)}`]}
                            icon={<UserRound aria-hidden className="h-5 w-5" />}
                        >
                            <IconButton danger icon={UserMinus} label={`Quitar acceso a ${admin.email}`} onClick={() => setRemoving(admin)} />
                        </ListRow>
                    ))}
                </ul>
            )}
            {adding && (
                <NewAdminSheet
                    saving={saving}
                    onSave={async (admin) => {
                        if (await add(admin)) setAdding(false);
                    }}
                    onClose={() => setAdding(false)}
                />
            )}
            <ConfirmDialog
                open={removing !== null}
                title="¿Quitar el acceso?"
                message={`${removing?.email} ya no va a poder entrar al panel.`}
                confirmLabel="Quitar acceso"
                onConfirm={() => {
                    if (removing) remove(removing.id);
                }}
                onCancel={() => setRemoving(null)}
            />
        </section>
    );
}
