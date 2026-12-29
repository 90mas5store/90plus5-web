import type { ReactNode } from 'react';
import ReportRows from './ReportRows';

const monthName = (key: string) => {
    const name = new Intl.DateTimeFormat('es-HN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));
    return name.charAt(0).toUpperCase() + name.slice(1);
};

interface MonthlyRowsProps<Row extends { month: string }> {
    label: string;
    rows: Row[];
    columns: Array<{ key: string; label: string; cell: (row: Row) => ReactNode }>;
}

/** Un mes por fila, del más nuevo al más viejo. */
export default function MonthlyRows<Row extends { month: string }>(props: MonthlyRowsProps<Row>) {
    return <ReportRows {...props} rowKey={({ month }) => month} rowName={({ month }) => monthName(month)} />;
}
