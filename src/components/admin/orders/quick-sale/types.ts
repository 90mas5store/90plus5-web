export interface QuickSaleDraftItem {
    uid: string;
    /** Sin producto es un artículo que no está en el catálogo. */
    productId: string | null;
    variantId: string | null;
    sizeId: string | null;
    label: string;
    quantity: number;
    unitPrice: number;
    unitCost: number | null;
}

export interface QuickSaleSuccessResult {
    orderId: string;
    orderRef: string;
    customerName: string;
    customerPhone: string | null;
    receiptText: string;
}
