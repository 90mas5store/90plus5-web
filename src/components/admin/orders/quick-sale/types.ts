export interface QuickSaleDraftItem {
    uid: string;
    source: 'catalog' | 'custom';
    productId: string | null;
    variantId: string | null;
    sizeId: string | null;
    label: string;
    versionLabel?: string | null;
    sizeLabel?: string | null;
    imageUrl?: string | null;
    quantity: number;
    unitPrice: number;
    unitCost: number | null;
}

export interface QuickSaleSuccessResult {
    orderId: string;
    orderRef: string;
    customerName: string;
    customerPhone: string | null;
    customerEmail: string | null;
    receiptText: string;
    emailSent: boolean;
}
