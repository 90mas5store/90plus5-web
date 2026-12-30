import { X } from 'lucide-react';

export default function SearchClearButton({ onClear }: { onClear: () => void }) {
    return (
        <button
            type="button"
            onClick={onClear}
            aria-label="Limpiar búsqueda"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-white/70 transition-colors hover:text-white"
        >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15">
                <X className="h-3 w-3" />
            </span>
        </button>
    );
}
