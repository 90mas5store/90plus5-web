import { useEffect, useState } from 'react';
import type { LiveGoalAlert } from '@/hooks/useLiveMatches';

const VISIBLE_MS = 45_000;

/** El último gol en vivo, mientras es noticia. */
export function useGoalAlert(): LiveGoalAlert | null {
    const [goal, setGoal] = useState<LiveGoalAlert | null>(null);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const onGoal = ({ detail }: CustomEvent<LiveGoalAlert>) => {
            if (!detail) return;
            setGoal(detail);
            clearTimeout(timer);
            timer = setTimeout(() => setGoal(null), VISIBLE_MS);
        };
        window.addEventListener('matchday:goal', onGoal as EventListener);
        return () => {
            window.removeEventListener('matchday:goal', onGoal as EventListener);
            clearTimeout(timer);
        };
    }, []);

    return goal;
}
