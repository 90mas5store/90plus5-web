'use client';

import { useMemo, useState } from 'react';
import { CONTROL } from '@/components/admin/surfaces';
import CheckRow from '@/components/admin/ui/CheckRow';
import { ListEmpty } from '@/components/admin/ui/ListState';
import Pager from '@/components/admin/ui/Pager';
import SearchInput from '@/components/admin/ui/SearchInput';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import { recipientKey, type AudienceFilter, type Candidate } from '@/lib/communications/audience';
import type { CommunicationRecipientInput } from '@/lib/communications/types';

const PAGE_SIZE = 6;

interface CandidateListProps<T> {
    rows: T[];
    /** El primero es el que viene puesto. */
    filters: AudienceFilter<T>[];
    toCandidate: (row: T) => Candidate;
    searchPlaceholder: string;
    selected: CommunicationRecipientInput[];
    /** En una promoción no se puede elegir a quien se dio de baja. */
    blockUnsubscribed: boolean;
    onAdd: (recipients: CommunicationRecipientInput[]) => void;
    onRemove: (recipient: CommunicationRecipientInput) => void;
}

/** Buscar, filtrar y marcar a varios de una sola vez. */
export default function CandidateList<T>({ rows, filters, toCandidate, searchPlaceholder, selected, blockUnsubscribed, onAdd, onRemove }: CandidateListProps<T>) {
    const [search, setSearch] = useState('');
    const [filterKey, setFilterKey] = useState(filters[0].key);
    const [wantedPage, setPage] = useState(1);

    const matches = useMemo(() => {
        const filter = filters.find(({ key }) => key === filterKey);
        const candidates = rows.filter((row) => filter.matches(row)).map(toCandidate);
        return matchText(candidates, search, ({ recipient, details }) => [recipient.name, ...details]);
    }, [rows, filters, filterKey, toCandidate, search]);
    const chosen = useMemo(() => new Set(selected.map(recipientKey)), [selected]);

    const canChoose = ({ unsubscribed }: Candidate) => !(blockUnsubscribed && unsubscribed);
    const missing = matches.filter((candidate) => canChoose(candidate) && !chosen.has(recipientKey(candidate.recipient)));
    const { rows: shown, page, totalPages } = pageOf(matches, wantedPage, PAGE_SIZE);

    return (
        <>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <SearchInput
                    value={search}
                    onChange={(value) => {
                        setSearch(value);
                        setPage(1);
                    }}
                    placeholder={searchPlaceholder}
                />
                <select
                    aria-label="Filtrar"
                    value={filterKey}
                    onChange={(event) => {
                        setFilterKey(event.target.value);
                        setPage(1);
                    }}
                    className={CONTROL}
                >
                    {filters.map(({ key, label }) => (
                        <option key={key} value={key}>
                            {label}
                        </option>
                    ))}
                </select>
            </div>
            {matches.length === 0 ? (
                <ListEmpty title="Nadie con ese filtro">Probá con otra búsqueda.</ListEmpty>
            ) : (
                <>
                    <button type="button" disabled={missing.length === 0} onClick={() => onAdd(missing.map(({ recipient }) => recipient))} className={TEXT_BUTTON}>
                        {missing.length === 0 ? 'Ya están todos elegidos' : `Elegir ${missing.length === 1 ? 'el que falta' : `los ${missing.length}`}`}
                    </button>
                    <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                        {shown.map((candidate) => {
                            const { recipient, details, unsubscribed } = candidate;
                            const checked = chosen.has(recipientKey(recipient));
                            return (
                                <CheckRow
                                    key={recipientKey(recipient)}
                                    title={recipient.name}
                                    details={[...details, unsubscribed && 'No quiere promociones']}
                                    checked={checked}
                                    disabled={!checked && !canChoose(candidate)}
                                    onToggle={() => (checked ? onRemove(recipient) : onAdd([recipient]))}
                                />
                            );
                        })}
                    </ul>
                    <Pager page={page} totalPages={totalPages} onChange={setPage} />
                </>
            )}
        </>
    );
}
