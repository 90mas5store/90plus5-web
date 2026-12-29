import type { ReactNode } from 'react';

interface ReportTableProps<Row> {
    label: string;
    /** Encabezado de la primera columna. */
    head: string;
    rows: Row[];
    rowKey: (row: Row) => string;
    rowName: (row: Row) => ReactNode;
    columns: Array<{ key: string; label: string; cell: (row: Row) => ReactNode }>;
    minWidthClass?: string;
}

/** Tabla de un reporte: nombres a la izquierda, números a la derecha. */
export default function ReportTable<Row>({ label, head, rows, rowKey, rowName, columns, minWidthClass = 'min-w-[680px]' }: ReportTableProps<Row>) {
    return (
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label={label}>
            <table className={`w-full text-sm ${minWidthClass}`}>
                <thead>
                    <tr className="text-left text-xs text-neutral-400">
                        <th scope="col" className="py-3 pr-4 font-semibold align-bottom">{head}</th>
                        {columns.map((column) => (
                            <th key={column.key} scope="col" className="py-3 px-2 text-right font-semibold align-bottom">{column.label}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {rows.map((row) => (
                        <tr key={rowKey(row)}>
                            <th scope="row" className="py-3 pr-4 text-left font-bold text-white">{rowName(row)}</th>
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
