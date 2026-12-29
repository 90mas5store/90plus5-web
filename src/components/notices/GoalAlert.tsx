import type { LiveGoalAlert } from '@/hooks/useLiveMatches';

/** Gol en vivo, en una línea. */
export default function GoalAlert({ goal }: { goal: LiveGoalAlert }) {
    return (
        <p className="flex w-full min-w-0 items-center gap-2 whitespace-nowrap text-xs text-white">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
            <span className="font-black uppercase">Gol</span>
            <span className="font-bold text-[#FFD700]">
                {goal.scoringPlayer || goal.scoringTeam} {goal.minute ? `(${goal.minute})` : ''}
            </span>
            <span aria-hidden="true" className="text-white/80">·</span>
            <span className="min-w-0 truncate font-bold text-white/90">
                {goal.homeTeam} {goal.homeScore} - {goal.awayScore} {goal.awayTeam}
            </span>
        </p>
    );
}
