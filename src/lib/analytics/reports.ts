/** Lo que más se vendió en un período. */
export interface BestSellerItem {
    name: string;
    team_name: string | null;
    season: string | null;
    units: number;
    revenue: number;
}

/** Camisas que los clientes compartieron. */
export interface ShareStatItem {
    product_name: string;
    team_name: string | null;
    season: string | null;
    count: number;
    last_shared_at?: string;
}
