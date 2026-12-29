import type { PendingShirt } from './pendingShirts';

export const FACTORY_COLUMNS = [
    'Equipo', 'Camiseta', 'Temporada', 'Versión', 'Talla', 'Cantidad', 'Parches', 'Nombre dorsal', 'Número dorsal', 'Pedido', 'Fecha',
] as const;

/** Filas para el proveedor: lo necesario para fabricar, sin datos del cliente. Un renglón por artículo del pedido. */
export function buildFactoryRows(shirts: PendingShirt[]): (string | number)[][] {
    const items = new Map<string, { shirt: PendingShirt; quantity: number }>();
    for (const shirt of shirts) {
        const row = items.get(shirt.itemId);
        if (row) row.quantity += 1;
        else items.set(shirt.itemId, { shirt, quantity: 1 });
    }
    return [...items.values()].map(({ shirt, quantity }) => [
        shirt.team, shirt.model, shirt.season, shirt.version || 'Estándar', shirt.size, quantity,
        shirt.patch || 'Sin parches', shirt.printName, shirt.printNumber, `#${shirt.orderRef}`, shirt.createdAt.slice(0, 10),
    ]);
}

/** Descarga el Excel en el navegador. `exceljs` pesa: se carga solo al usarlo. */
export async function downloadFactorySheet(shirts: PendingShirt[], filename: string): Promise<void> {
    const ExcelJS = (await import('exceljs')).default;
    const rows = buildFactoryRows(shirts);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Camisas');
    sheet.columns = FACTORY_COLUMNS.map((header, i) => ({
        header,
        width: Math.max(header.length, ...rows.map((r) => String(r[i]).length)) + 2,
    }));
    sheet.getRow(1).font = { bold: true };
    sheet.addRows(rows);

    const url = URL.createObjectURL(
        new Blob([await workbook.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
