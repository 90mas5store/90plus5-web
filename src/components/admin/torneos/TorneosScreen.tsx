'use client';

import { useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SaveBar from '@/components/admin/ui/SaveBar';
import SearchInput from '@/components/admin/ui/SearchInput';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON, HINT } from '@/components/admin/ui/styles';
import LeagueCodeSheet from './LeagueCodeSheet';
import LeagueGroups from './LeagueGroups';
import LeagueRow from './LeagueRow';
import { useTorneosManager } from './useTorneosManager';

/** De qué torneos se traen los partidos que muestra la tienda. */
export default function TorneosScreen() {
    const manager = useTorneosManager();
    const { state, followed, found, query } = manager;
    const [isAddingCode, setIsAddingCode] = useState(false);
    const isReady = state === 'ready';

    return (
        <section className={CARD}>
            <SectionHeader
                title="Partidos"
                count={isReady ? `${followed.filter(({ slug }) => manager.isOn(slug)).length} torneos` : undefined}
                description="Los partidos de la tienda salen de los torneos que tengás encendidos."
            />
            {state === 'loading' && <ListLoading label="Cargando los torneos" />}
            {state === 'failed' && <LoadFailed onRetry={manager.load} />}
            {isReady && (
                <>
                    <SearchInput value={query} onChange={manager.setQuery} placeholder="Buscar equipo, país o torneo" />
                    <div className="mt-2">
                        {!manager.isSearching ? (
                            <LeagueGroups manager={manager} />
                        ) : found.length > 0 ? (
                            <ul className="divide-y divide-white/[0.06]">
                                {found.map((league) => (
                                    <LeagueRow key={league.slug} league={league} manager={manager} />
                                ))}
                            </ul>
                        ) : (
                            <ListEmpty title="No encontramos ese torneo">Probá con el país, o agregalo con su código.</ListEmpty>
                        )}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4">
                        <button type="button" onClick={() => setIsAddingCode(true)} className={ADD_BUTTON}>
                            Agregar con código
                        </button>
                        <p className={HINT}>Los resultados vienen de ESPN.</p>
                    </div>
                </>
            )}
            {isAddingCode && (
                <LeagueCodeSheet
                    isFollowed={manager.isFollowed}
                    onAdd={(league) => {
                        manager.add(league);
                        setIsAddingCode(false);
                    }}
                    onClose={() => setIsAddingCode(false)}
                />
            )}
            {isReady && manager.isDirty && <SaveBar saving={manager.saving} saveLabel="Guardar" onSave={manager.save} onDiscard={manager.discard} />}
        </section>
    );
}
