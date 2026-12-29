import { LOYALTY } from '@/lib/config/loyalty';

/** Un cliente con todo lo que compró, sin contar pedidos cancelados ni archivados. */
export interface TopBuyer {
    email: string;
    name: string;
    phone: string;
    totalSpent: number;
    totalOrders: number;
    totalJerseys: number;
    lastOrderDate: string;
    /** Premios ganados: uno cada `LOYALTY.shirtsPerReward` camisas. */
    rewards: number;
    shirtsUntilNext: number;
}

export function rewardProgress(shirts: number): Pick<TopBuyer, 'rewards' | 'shirtsUntilNext'> {
    const { shirtsPerReward } = LOYALTY;
    return { rewards: Math.floor(shirts / shirtsPerReward), shirtsUntilNext: shirtsPerReward - (shirts % shirtsPerReward) };
}

/** Código fácil de reconocer en la lista de cupones: VIP5-MARIA-4821. */
export function rewardCode({ name, totalJerseys }: Pick<TopBuyer, 'name' | 'totalJerseys'>): string {
    const milestone = Math.max(1, rewardProgress(totalJerseys).rewards) * LOYALTY.shirtsPerReward;
    const first = name.normalize('NFD').replace(/\p{Diacritic}/gu, '').split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '') || 'VIP';
    return `VIP${milestone}-${first}-${Math.floor(1000 + Math.random() * 9000)}`;
}
