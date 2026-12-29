'use client';

import { useState } from 'react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import Pager from '@/components/admin/ui/Pager';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { useAdminReport } from '@/hooks/useAdminReport';
import { useSubmit } from '@/hooks/useSubmit';
import useToastMessage from '@/hooks/useToastMessage';
import { pageOf } from '@/lib/admin/pagedList';
import type { UnsubscribeRow } from '@/lib/communications/types';
import { formatShortDate } from '@/lib/utils';

const ENDPOINT = '/api/admin/communications/unsubscribes';

async function reactivate(email: string) {
    const response = await fetch(ENDPOINT, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
    const data = await response.json().catch(() => ({}));
    return { success: response.ok, error: data.error };
}

export default function UnsubscribesManager() {
    const { report, failed, retry } = useAdminReport<{ unsubscribes: UnsubscribeRow[] }>(ENDPOINT);
    const { saving, submit } = useSubmit();
    const toast = useToastMessage();
    const [wantedPage, setPage] = useState(1);
    const [asking, setAsking] = useState<string | null>(null);
    const all = report?.unsubscribes ?? [];
    const { rows, page, totalPages } = pageOf(all, wantedPage);

    return (
        <section className={CARD}>
            <SectionHeader title="No quieren promociones" count={report && all.length} description="Se saltan solos en las promociones. Los avisos de su pedido sí les llegan." />
            {failed ? (
                <LoadFailed onRetry={retry} />
            ) : !report ? (
                <ListLoading label="Cargando bajas" />
            ) : all.length === 0 ? (
                <ListEmpty title="Nadie se ha dado de baja" />
            ) : (
                <>
                    <ul className="divide-y divide-white/[0.06]">
                        {rows.map(({ email, unsubscribed_at, reason }) => (
                            <ListRow key={email} title={email} details={[`Desde el ${formatShortDate(unsubscribed_at)}`, reason]}>
                                <button type="button" disabled={saving} onClick={() => setAsking(email)} className={TEXT_BUTTON}>
                                    Reactivar
                                </button>
                            </ListRow>
                        ))}
                    </ul>
                    <Pager page={page} totalPages={totalPages} onChange={setPage} />
                </>
            )}
            <ConfirmDialog
                open={asking !== null}
                danger={false}
                title="¿Volver a mandarle promociones?"
                message={`${asking} pidió no recibirlas. Hacelo solo si te lo pidió.`}
                confirmLabel="Reactivar"
                onConfirm={() =>
                    void submit(
                        () => reactivate(asking),
                        () => {
                            toast.success('Vuelve a recibir promociones');
                            retry();
                        },
                    )
                }
                onCancel={() => setAsking(null)}
            />
        </section>
    );
}
