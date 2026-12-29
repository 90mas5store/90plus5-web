'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { AdminPlayer } from '@/types/adminProduct';

const COLUMNS = 'id, name, number, active';

/** Plantilla activa del equipo elegido. */
export function useTeamPlayers(teamId: string) {
    const [loaded, setLoaded] = useState<{ teamId: string; players: AdminPlayer[]; failed: boolean }>({ teamId: '', players: [], failed: false });

    useEffect(() => {
        if (!teamId) return;
        let mounted = true;
        void createClient()
            .from('players')
            .select(COLUMNS)
            .eq('team_id', teamId)
            .eq('active', true)
            .order('number')
            .then(({ data, error }) => {
                if (error) console.error('Error cargando jugadores del equipo:', error);
                if (mounted) setLoaded({ teamId, players: data ?? [], failed: Boolean(error) });
            });
        return () => {
            mounted = false;
        };
    }, [teamId]);

    const addPlayer = useCallback(
        async (name: string, number: number): Promise<AdminPlayer> => {
            const { data, error } = await createClient()
                .from('players')
                .insert({ team_id: teamId, name: name.trim().toUpperCase(), number, active: true })
                .select(COLUMNS)
                .single();
            if (error) throw error;
            setLoaded((prev) => ({ ...prev, players: [...prev.players, data].sort((a, b) => a.number - b.number) }));
            return data;
        },
        [teamId]
    );

    const current = loaded.teamId === teamId;
    return { players: current ? loaded.players : [], loadingPlayers: Boolean(teamId) && !current, failed: current && loaded.failed, addPlayer };
}
