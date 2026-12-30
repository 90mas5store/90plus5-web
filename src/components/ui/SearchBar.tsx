'use client';

import { useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import SearchClearButton from '@/components/search/SearchClearButton';
import SearchPanel from '@/components/search/SearchPanel';
import { useSearchSession } from '@/hooks/useSearchSession';
import type { SearchBarProps } from '@/types/search';

/** Buscador de PC y tablet: el campo se abre en el encabezado y el panel cuelga de él. */
export default function SearchBar({ value, onChange, onClose, placeholder }: SearchBarProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const search = useSearchSession({ value, onChange, onClose, inputRef, resultsRef: panelRef });

    useEffect(() => {
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (event.target instanceof Node && !containerRef.current?.contains(event.target)) onClose();
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    return (
        <div ref={containerRef} className="relative w-full">
            <form
                onSubmit={search.submit}
                role="search"
                className="flex h-12 items-center rounded-2xl border border-white/25 bg-[#141414] pl-1 pr-1.5 focus-within:border-white/50"
            >
                <label htmlFor="search-input" className="sr-only">
                    Buscar productos
                </label>
                <button
                    type="submit"
                    aria-label="Buscar"
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-white/70 transition-colors hover:text-white"
                >
                    <Search className="h-5 w-5" />
                </button>
                <input
                    {...search.inputProps}
                    ref={inputRef}
                    id="search-input"
                    placeholder={placeholder}
                    className="h-full min-w-0 flex-1 bg-transparent text-base font-medium text-white outline-none placeholder:text-neutral-400 focus-visible:outline-none"
                />
                {value && <SearchClearButton onClear={() => search.write('')} />}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar búsqueda"
                    className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 px-2.5 text-sm font-medium text-neutral-300 transition-colors hover:text-white"
                >
                    Cerrar
                    <kbd className="font-mono text-xs text-neutral-400">Esc</kbd>
                </button>
            </form>

            <div className="absolute right-0 top-full z-[100] mt-2 w-[480px] max-w-[94vw] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e0e0e]/95 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-3xl lg:w-[560px]">
                <SearchPanel search={search} panelRef={panelRef} />
            </div>
        </div>
    );
}
