import { Calculator, Download, Zap } from 'lucide-react';
import { PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import PageHeader from '@/components/admin/ui/PageHeader';

interface AccountingHeaderProps {
    onQuickSale: () => void;
    /** Sin ventas ni gastos no hay nada que descargar. */
    onDownload?: () => void;
}

export default function AccountingHeader({ onQuickSale, onDownload }: AccountingHeaderProps) {
    return (
        <PageHeader icon={Calculator} title="Contabilidad" description="Lo que entró, lo que salió y lo que quedó.">
            <button type="button" onClick={onDownload} disabled={!onDownload} title="Descargar para Excel" className={`${SECONDARY} disabled:pointer-events-none disabled:opacity-40`}>
                <Download aria-hidden className="h-4 w-4" />
                Descargar
            </button>
            <button type="button" onClick={onQuickSale} className={PRIMARY}>
                <Zap aria-hidden className="h-4 w-4" />
                Venta rápida
            </button>
        </PageHeader>
    );
}
