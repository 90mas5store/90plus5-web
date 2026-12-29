import type { TopBuyer } from '@/lib/orders/loyalty';

export const shirtsLabel = (count: number) => (count === 1 ? '1 camisa' : `${count} camisas`);

export function customerReward({ rewards, shirtsUntilNext }: Pick<TopBuyer, 'rewards' | 'shirtsUntilNext'>): string {
    if (rewards > 0) return rewards === 1 ? 'Ganó 1 premio' : `Ganó ${rewards} premios`;
    return `Le ${shirtsUntilNext === 1 ? 'falta' : 'faltan'} ${shirtsLabel(shirtsUntilNext)}`;
}
