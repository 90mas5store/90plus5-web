import { Download, Zap } from 'lucide-react';
import { PRIMARY, SECONDARY } from '@/components/admin/surfaces';

interface AccountingHeaderProps {
    onQuickSale: () => void;
    /** Sin ventas ni gastos no hay nada que descargar. */
    onDownload?: () => void;
}

export default function AccountingHeader({ onQuickSale, onDownload }: AccountingHeaderProps) {
    return (
        <div className="flex items-center justify-between gap-3">
            <h1 className="min-w-0 truncate text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight">Contabilidad</h1>
            <div className="flex shrink-0 items-center gap-2">
                <button
                    type="button"
                    onClick={onDownload}
                    disabled={!onDownload}
                    aria-label="Descargar para Excel"
                    title="Descargar para Excel"
                    className={`${SECONDARY} h-11 w-11 !p-0 disabled:opacity-40 disabled:pointer-events-none`}
                >
                    <Download className="h-4 w-4" />
                </button>
                <button type="button" onClick={onQuickSale} className={`${PRIMARY} min-h-11`}>
                    <Zap aria-hidden className="h-4 w-4" />
                    Venta rápida
                </button>
            </div>
        </div>
    );
}
