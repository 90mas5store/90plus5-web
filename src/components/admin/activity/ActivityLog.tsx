'use client';

import { CARD, INPUT } from '@/components/admin/surfaces';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { addDays } from '@/lib/accounting/period';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { dayLabel } from '@/lib/audit/activity';
import { ADMIN_LOG_AREAS } from '@/lib/config/adminLog';
import ActivityRow from './ActivityRow';
import { useActivity } from './useActivity';

const SELECT = `${INPUT} min-h-11 min-w-0 !text-base sm:!text-sm [&>option]:bg-[#0a0c10]`;

export default function ActivityLog() {
    const { days, people, area, setArea, person, setPerson, busy, failed, hasMore, retry, loadMore } = useActivity();
    const today = formatDateKeyInStoreTz(new Date());
    const severalPeople = people.length > 1;

    return (
        <section aria-label="Actividad" className="mx-auto max-w-3xl space-y-4">
            <div className={`grid gap-2 ${severalPeople ? 'grid-cols-2' : ''}`}>
                <select aria-label="Qué cambió" value={area} onChange={(event) => setArea(event.target.value)} className={SELECT}>
                    <option value="">Todo</option>
                    {ADMIN_LOG_AREAS.map(({ value, label }) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                {severalPeople && (
                    <select aria-label="Quién lo hizo" value={person} onChange={(event) => setPerson(event.target.value)} className={SELECT}>
                        <option value="">Todos</option>
                        {people.map((email) => (
                            <option key={email} value={email}>
                                {email}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            {!days && !failed && <div role="status" aria-label="Cargando" className={`${CARD} h-80 animate-pulse motion-reduce:animate-none`} />}
            {days?.length === 0 && !failed && (
                <div className={`${CARD} text-center text-sm text-neutral-400`}>{area || person ? 'No hay cambios con esos filtros.' : 'Todavía no hay cambios.'}</div>
            )}

            <div aria-busy={busy} className={`space-y-4 transition-opacity ${busy ? 'opacity-50' : ''}`}>
                {days?.map(({ day, groups }) => (
                    <section key={day}>
                        <h2 className="px-1 pb-2 text-sm font-bold text-neutral-300">{dayLabel(day, today, addDays(today, -1))}</h2>
                        <ul className={`${CARD} divide-y divide-white/[0.06] !py-1.5`}>
                            {groups.map((group) => (
                                <li key={group.key}>
                                    <ActivityRow group={group} showAdmin={severalPeople} />
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>

            {failed && (
                <div role="alert" className={`${CARD} space-y-3 text-center`}>
                    <p className="text-sm text-neutral-300">No se pudo cargar la actividad.</p>
                    <button type="button" onClick={retry} className={ADD_BUTTON}>
                        Volver a intentar
                    </button>
                </div>
            )}
            {hasMore && !failed && (
                <button type="button" disabled={busy} onClick={loadMore} className={`${ADD_BUTTON} w-full`}>
                    Ver más antiguos
                </button>
            )}
        </section>
    );
}
