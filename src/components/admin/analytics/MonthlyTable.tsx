import type { ReactNode } from 'react';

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
export default function MonthlyTable<Row extends { month: string }>({ label, rows, columns }: MonthlyTableProps<Row>) {
    return (
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label={label}>
            <table className="w-full min-w-[680px] text-sm">
                <thead>
                    <tr className="text-left text-xs text-neutral-400">
                        <th scope="col" className="py-3 pr-4 font-semibold">Mes</th>
                        {columns.map((column) => (
                            <th key={column.key} scope="col" className="py-3 px-2 text-right font-semibold align-bottom">{column.label}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {rows.map((row) => (
                        <tr key={row.month}>
                            <th scope="row" className="py-3 pr-4 text-left font-bold text-white whitespace-nowrap">{monthName(row.month)}</th>
                            {columns.map((column) => (
                                <td key={column.key} className="py-3 px-2 text-right tabular-nums text-white">{column.cell(row)}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
