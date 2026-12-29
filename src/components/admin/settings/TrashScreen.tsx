'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import { formatDate } from '@/lib/utils';
import { TRASH_KINDS, useTrash, type TrashItem, type TrashKind } from './useTrash';

export default function TrashScreen() {
    const router = useRouter();
    const { trash, state, busy, load, restore, destroy } = useTrash();
    const [picked, setPicked] = useState<TrashKind | null>(null);
    const [removing, setRemoving] = useState<TrashItem | null>(null);

    // Solo se muestran los tipos que tienen algo
    const kinds = TRASH_KINDS.filter(({ value }) => trash[value].length > 0);
    const active = kinds.find(({ value }) => value === picked) ?? kinds[0];
    const kind = active?.value;

    return (
        <section className={CARD}>
            <SectionHeader title="Papelera" description="Lo que se borró se puede restaurar. Los pedidos archivados nunca se borran del todo." />
            {state === 'loading' && <ListLoading label="Cargando la papelera" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && !kind && <ListEmpty title="La papelera está vacía" />}
            {state === 'ready' && kind && (
                <>
                    <Segmented
                        wrap
                        label="Qué ver"
                        options={kinds.map(({ value, label }) => ({ value, label: `${label} · ${trash[value].length}` }))}
                        value={kind}
                        onChange={(value) => setPicked(value)}
                    />
                    <ul className="mt-2 divide-y divide-white/[0.06]">
                        {trash[kind].map((item) => (
                            <ListRow
                                key={item.id}
                                title={item.name}
                                details={[item.detail, `${kind === 'orders' ? 'Archivado' : 'Borrado'} el ${formatDate(item.at, false)}`]}
                                image={item.image}
                                fit={kind === 'products' ? 'cover' : 'contain'}
                                onOpen={kind === 'orders' ? () => router.push(`/admin/orders/${item.id}`) : undefined}
                            >
                                <IconButton icon={RotateCcw} label={`Restaurar ${item.name}`} disabled={busy === item.id} onClick={() => restore(kind, item.id)} />
                                {kind !== 'orders' && (
                                    <IconButton danger icon={Trash2} label={`Borrar para siempre ${item.name}`} disabled={busy === item.id} onClick={() => setRemoving(item)} />
                                )}
                            </ListRow>
                        ))}
                    </ul>
                </>
            )}
            <ConfirmDialog
                open={removing !== null}
                title="¿Borrar para siempre?"
                message={`«${removing?.name}» ya no se va a poder recuperar.`}
                confirmLabel="Borrar para siempre"
                onConfirm={() => {
                    if (removing && kind && kind !== 'orders') destroy(kind, removing.id);
                }}
                onCancel={() => setRemoving(null)}
            />
        </section>
    );
}
