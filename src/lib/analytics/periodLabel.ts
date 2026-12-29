const inUtc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-HN', { ...options, timeZone: 'UTC' });
const DAY = inUtc({ day: 'numeric', month: 'short' });
const MONTH = inUtc({ month: 'short', year: 'numeric' });

/** «2026-12-05» → «5 dic»; «2026-12» → «dic 2026». */
export function periodLabel(period: string): string {
    const isDay = period.length > 7;
    const date = new Date(`${isDay ? period : `${period}-01`}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? period : (isDay ? DAY : MONTH).format(date);
}
