import type { ReactNode } from 'react';
import ReportTable from './ReportTable';

const monthName = (key: string) => {
    const name = new Intl.DateTimeFormat('es-HN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));
    return name.charAt(0).toUpperCase() + name.slice(1);
};

interface MonthlyTableProps<Row extends { month: string }> {
    label: string;
    rows: Row[];
    columns: Array<{ key: string; label: string; cell: (row: Row) => ReactNode }>;
}

/** Un mes por fila, del más nuevo al más viejo. */
export default function MonthlyTable<Row extends { month: string }>(props: MonthlyTableProps<Row>) {
    return (
        <ReportTable
            {...props}
            head="Mes"
            rowKey={({ month }) => month}
            rowName={({ month }) => <span className="whitespace-nowrap">{monthName(month)}</span>}
        />
    );
}
