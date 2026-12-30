export interface SearchResult {
    type: 'product' | 'category' | 'league' | 'player';
    id: string;
    title: string;
    subtitle?: string;
    image?: string;
    price?: number;
    /** Hay versiones más caras: el precio se anuncia con «Desde». */
    hasPriceRange?: boolean;
    href: string;
    liveScore?: string;
    liveMinute?: string;
    isLive?: boolean;
    isUpcoming?: boolean;
    isFinished?: boolean;
    playerNumber?: string;
    productCount?: number;
}

export interface QuickClub {
    name: string;
    logoUrl?: string;
    query: string;
    count?: number;
    /** Juega en alguna liga. Una marca de tenis también se carga como equipo, pero no es un club. */
    hasLeague?: boolean;
}

export interface SearchBarProps {
    value: string;
    onChange: (value: string) => void;
    onClose: () => void;
    placeholder?: string;
}
