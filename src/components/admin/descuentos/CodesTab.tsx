'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { Copy, Plus, Tag } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import Pager from '@/components/admin/ui/Pager';
import SearchInput from '@/components/admin/ui/SearchInput';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Switch from '@/components/admin/ui/Switch';
import { ADMIN_PAGE_SIZE, matchText, pageOf } from '@/lib/admin/pagedList';
import { formatDate } from '@/lib/utils';
import DiscountSheet from './DiscountSheet';
import { newDiscount, scopeText, toForm, whyEnded, type DiscountForm } from './types';
import { useDiscounts } from './useDiscounts';

const copy = (code: string) =>
    navigator.clipboard.writeText(code).then(
        () => toast.success(`${code} copiado`),
        () => toast.error('No se pudo copiar')
    );

/** Los cupones que se escriben al finalizar la compra. */
export default function CodesTab() {
    const { codes, state, saving, load, save, toggle, remove } = useDiscounts();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<DiscountForm | null>(null);
    const [removing, setRemoving] = useState<DiscountForm | null>(null);

    const list = pageOf(matchText(codes, search, ({ code, description }) => [code, description]), page);
    const usable = codes.filter((code) => code.active && !whyEnded(code)).length;

    return (
        <section className={CARD}>
            <SectionHeader title="Cupones" count={state === 'ready' ? `${usable} ${usable === 1 ? 'sirve' : 'sirven'} hoy` : undefined}>
                <button type="button" onClick={() => setEditing(newDiscount())} className={`${PRIMARY} min-h-11`}>
                    <Plus aria-hidden className="h-4 w-4" />
                    Nuevo
                </button>
            </SectionHeader>
            {codes.length > ADMIN_PAGE_SIZE && <SearchInput value={search} onChange={setSearch} placeholder="Buscar por código o descripción" className="mb-2" />}
            {state === 'loading' && <ListLoading label="Cargando los cupones" />}
            {state === 'failed' && <LoadFailed onRetry={load} />}
            {state === 'ready' && codes.length === 0 && <ListEmpty title="Todavía no hay cupones">Creá uno para una campaña o para un cliente fiel.</ListEmpty>}
            {codes.length > 0 && list.totalCount === 0 && <ListEmpty title="No hay resultados">Probá con otra búsqueda.</ListEmpty>}
            <ul className="divide-y divide-white/[0.06]">
                {list.rows.map((item) => (
                    <ListRow
                        key={item.id}
                        title={`${item.code} · ${item.discount_pct}%`}
                        details={[
                            item.active ? whyEnded(item) : 'Apagado',
                            scopeText(item),
                            `${item.used_count}${item.max_uses ? ` de ${item.max_uses}` : ''} ${item.used_count === 1 && !item.max_uses ? 'uso' : 'usos'}`,
                            item.expires_at && `Vence el ${formatDate(item.expires_at, false)}`,
                            item.description,
                        ]}
                        icon={<Tag aria-hidden className="h-5 w-5" />}
                        dimmed={!item.active || Boolean(whyEnded(item))}
                        onOpen={() => setEditing(toForm(item))}
                        openLabel={`Editar ${item.code}`}
                    >
                        <IconButton icon={Copy} label={`Copiar ${item.code}`} onClick={() => copy(item.code)} />
                        <Switch hideLabel label={`${item.code} encendido`} checked={item.active} onChange={(active) => toggle(item, active)} />
                    </ListRow>
                ))}
            </ul>
            <Pager page={list.page} totalPages={list.totalPages} onChange={setPage} />

            {editing && (
                <DiscountSheet
                    initial={editing}
                    saving={saving}
                    onSave={async (form) => {
                        if (await save(form)) setEditing(null);
                    }}
                    onDelete={() => setRemoving(editing)}
                    onClose={() => setEditing(null)}
                />
            )}
            <ConfirmDialog
                open={removing !== null}
                title="¿Borrar este cupón?"
                message={`${removing?.code} no se puede recuperar. Si solo querés que deje de servir, apagalo.`}
                confirmLabel="Borrar"
                onConfirm={() => {
                    if (removing?.id) remove(removing.id);
                    setEditing(null);
                }}
                onCancel={() => setRemoving(null)}
            />
        </section>
    );
}
