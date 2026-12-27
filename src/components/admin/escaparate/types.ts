import React from 'react';

export type EscaparateTab = 'special' | 'marquesina' | 'matchday' | 'estilos' | 'redes' | 'ayuda';

export interface EscaparateTabItem {
    key: EscaparateTab;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string; size?: number }>;
    badge?: string;
    liveDot?: boolean;
}

