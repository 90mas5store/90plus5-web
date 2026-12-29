import type { AnalyticsRange } from '@/lib/analytics/types';
import { RANGE_LABELS } from '@/lib/analytics/exportReport';

export const ANALYTICS_VIEWS = [
    { value: 'overview', label: 'Resumen' },
    { value: 'catalog', label: 'Camisas' },
    { value: 'audience', label: 'Visitas' },
    { value: 'monthly', label: 'Meses' },
    { value: 'google', label: 'Google' },
] as const;

export type AnalyticsSubView = (typeof ANALYTICS_VIEWS)[number]['value'];

export const ANALYTICS_RANGES = (Object.keys(RANGE_LABELS) as AnalyticsRange[]).map((value) => ({ value, label: RANGE_LABELS[value] }));
