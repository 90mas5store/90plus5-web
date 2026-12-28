'use client';

import { Analytics as VercelAnalytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { useMeasurementAllowed } from '@/hooks/useMeasurementAllowed';

/** Visitas y velocidad de Vercel, solo con permiso del cliente. */
export default function VercelAnalyticsWrapper() {
    if (!useMeasurementAllowed()) return null;
    return (
        <>
            <VercelAnalytics />
            <SpeedInsights />
        </>
    );
}
