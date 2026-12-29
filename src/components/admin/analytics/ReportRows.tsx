import type { ReactNode } from 'react';

interface ReportRowsProps<Row> {
    label: string;
    rows: Row[];
    rowKey: (row: Row) => string;
    rowName: (row: Row) => ReactNode;
    columns: Array<{ key: string; label: string; cell: (row: Row) => ReactNode }>;
}

/** Reporte de varios números por fila. Los números se acomodan debajo del nombre: nunca se desplaza de lado. */
export default function ReportRows<Row>({ label, rows, rowKey, rowName, columns }: ReportRowsProps<Row>) {
    return (
        <ul aria-label={label} className="divide-y divide-white/[0.06]">
            {rows.map((row) => (
                <li key={rowKey(row)} className="py-3.5">
                    <h3 className="text-sm font-bold text-white">{rowName(row)}</h3>
                    <dl className="mt-2 grid grid-cols-3 gap-x-3 gap-y-3 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
                        {columns.map((column) => (
                            <div key={column.key} className="flex flex-col-reverse justify-end">
                                <dt className="text-[11px] leading-tight text-neutral-400">{column.label}</dt>
                                <dd className="text-base font-black tabular-nums text-white">{column.cell(row)}</dd>
                            </div>
                        ))}
                    </dl>
                </li>
            ))}
        </ul>
    );
}
