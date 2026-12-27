'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { INITIAL_SOCIAL_SETTINGS, type SocialSettings } from '@/lib/config/socialLinks';

const SocialSettingsContext = createContext<SocialSettings>(INITIAL_SOCIAL_SETTINGS);

/** El layout raíz lee las redes del admin y las comparte con el footer y la franja "Seguinos". */
export function SocialSettingsProvider({ settings, children }: { settings: SocialSettings; children: ReactNode }) {
    return <SocialSettingsContext.Provider value={settings}>{children}</SocialSettingsContext.Provider>;
}

export const useSocialSettings = () => useContext(SocialSettingsContext);
