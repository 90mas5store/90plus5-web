import { ChevronLeft, ChevronRight } from 'lucide-react';
import IconButton from './IconButton';

interface PagerProps {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

export default function Pager({ page, totalPages, onChange }: PagerProps) {
    if (totalPages <= 1) return null;
    return (
        <nav aria-label="Páginas" className="mt-2 flex items-center justify-center gap-2 border-t border-white/[0.06] pt-2">
            <IconButton icon={ChevronLeft} label="Página anterior" disabled={page <= 1} onClick={() => onChange(page - 1)} />
            <span className="text-xs font-semibold text-neutral-300">
                Página {page} de {totalPages}
            </span>
            <IconButton icon={ChevronRight} label="Página siguiente" disabled={page >= totalPages} onClick={() => onChange(page + 1)} />
        </nav>
    );
}
