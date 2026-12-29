'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import SearchInput from '@/components/admin/ui/SearchInput';
import { ListEmpty } from '@/components/admin/ui/ListState';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import Portal from '@/components/ui/Portal';
import { useModalDialog } from '@/hooks/useModalDialog';
import { requestLeave } from '@/lib/navigation/leaveGuard';
import SearchHits, { hitDomId } from './SearchHits';
import { useAdminSearch } from './useAdminSearch';

/** Buscador del panel: pantalla completa en el celular, ventana en la computadora. */
export default function SearchWindow({ onClose }: { onClose: () => void }) {
    const router = useRouter();
    const ref = useModalDialog<HTMLDivElement>(true, onClose);
    const [query, setQuery] = useState('');
    const [index, setIndex] = useState(0);
    const { groups, searching, loading, failed } = useAdminSearch(query);
    const hits = groups.flatMap((group) => group.hits);
    const selected = searching ? hits[Math.min(index, hits.length - 1)] : undefined;

    useEffect(() => {
        ref.current?.querySelector('input')?.focus();
    }, [ref]);

    const move = (step: number) => {
        if (hits.length === 0) return;
        const next = (Math.min(index, hits.length - 1) + step + hits.length) % hits.length;
        setIndex(next);
        document.getElementById(hitDomId(hits[next]))?.scrollIntoView({ block: 'nearest' });
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            move(event.key === 'ArrowDown' ? 1 : -1);
        } else if (event.key === 'Enter' && selected && event.target instanceof HTMLInputElement) {
            event.preventDefault();
            onClose();
            requestLeave(() => router.push(selected.href));
        }
    };

    return (
        <Portal>
            <div
                className="fixed inset-0 z-[100] flex justify-center bg-black/75 sm:p-4 sm:pt-[10dvh]"
                onClick={(event) => event.target === event.currentTarget && onClose()}
            >
                <div
                    ref={ref}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Buscar en el panel"
                    tabIndex={-1}
                    onKeyDown={onKeyDown}
                    className="flex h-full w-full flex-col overflow-hidden border-white/[0.12] bg-[#0a0c10] pt-[env(safe-area-inset-top)] !outline-none sm:h-auto sm:max-h-[75dvh] sm:max-w-2xl sm:self-start sm:rounded-3xl sm:border"
                >
                    <div className="flex shrink-0 items-center gap-3 border-b border-white/[0.06] p-3">
                        <SearchInput
                            value={query}
                            onChange={(value) => {
                                setQuery(value);
                                setIndex(0);
                            }}
                            placeholder="Pedido, cliente, camisa o pantalla"
                            className="min-w-0 flex-1"
                        />
                        <button type="button" onClick={onClose} className={`${TEXT_BUTTON} pr-1`}>
                            Cerrar
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto overscroll-contain px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
                        {failed && (
                            <p role="alert" className="px-2 pt-4 text-xs text-amber-300">
                                No se pudieron buscar pedidos, productos ni clientes. Solo ves las pantallas.
                            </p>
                        )}
                        <SearchHits groups={groups} selected={selected} onOpen={onClose} />
                        {searching && hits.length === 0 && (
                            <ListEmpty title={loading ? 'Buscando…' : `Nada con «${query.trim()}»`}>{!loading && 'Probá con el número del pedido, el nombre del cliente o el equipo.'}</ListEmpty>
                        )}
                    </div>
                </div>
            </div>
        </Portal>
    );
}
