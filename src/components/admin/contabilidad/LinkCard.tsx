import { ChevronRight } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';

interface LinkCardProps {
    title: string;
    detail: string;
    warning?: boolean;
    onClick: () => void;
}

export default function LinkCard({ title, detail, warning = false, onClick }: LinkCardProps) {
    return (
        <button type="button" onClick={onClick} className={`${CARD} flex w-full items-center justify-between gap-3 !py-4 text-left hover:border-white/20 transition-colors`}>
            <span className="min-w-0">
                <span className={`block text-base font-black ${warning ? 'text-amber-300' : 'text-white'}`}>{title}</span>
                <span className="block text-xs sm:text-sm text-neutral-400">{detail}</span>
            </span>
            <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-neutral-500" />
        </button>
    );
}
