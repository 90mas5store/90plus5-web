'use client';

import { useState } from 'react';
import QuickSaleForm from './QuickSaleForm';
import QuickSaleReceiptView from './QuickSaleReceiptView';
import { useQuickSale } from './useQuickSale';

interface QuickSaleSheetProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

/** Venta por WhatsApp, Instagram o en persona. Si se cierra a medias, lo escrito sigue ahí al volver. */
export default function QuickSaleSheet({ isOpen, onClose, onSuccess }: QuickSaleSheetProps) {
    const sale = useQuickSale(onSuccess);
    const [wasOpen, setWasOpen] = useState(isOpen);
    const { result, restart } = sale;

    // Al volver después de una venta terminada, se empieza otra
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        if (!isOpen && result) restart();
    }

    if (!isOpen) return null;
    if (result) return <QuickSaleReceiptView result={result} onRegisterAnother={restart} onClose={onClose} />;
    return <QuickSaleForm sale={sale} onClose={onClose} />;
}
