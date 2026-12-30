'use client';

import { useRef, type RefObject } from 'react';
import { Search } from 'lucide-react';
import SearchClearButton from '@/components/search/SearchClearButton';
import SearchPanel from '@/components/search/SearchPanel';
import { useSearchSession } from '@/hooks/useSearchSession';
import type { SearchBarProps } from '@/types/search';

interface MobileSearchProps extends SearchBarProps {
    inputRef: RefObject<HTMLInputElement | null>;
}

/** Buscador del teléfono: el campo va abajo, junto al teclado y al pulgar, y los resultados encima. */
export default function MobileSearch({ value, onChange, onClose, placeholder, inputRef }: MobileSearchProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    const search = useSearchSession({ value, onChange, onClose, inputRef, resultsRef: panelRef });

    return (
        <>
            <div className="min-h-0 w-full flex-1">
                <SearchPanel search={search} panelRef={panelRef} />
            </div>

            <div className="shrink-0 border-t border-white/[0.08] bg-[#0c0d12] pb-[env(safe-area-inset-bottom,0px)] group-data-[keyboard]/search:pb-0">
                <div className="flex h-16 items-center gap-1 pl-3.5 pr-1.5">
                    <form
                        onSubmit={search.submit}
                        role="search"
                        className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-white/15 bg-white/[0.08] pl-3 transition-colors focus-within:border-white/50"
                    >
                        <Search className="pointer-events-none h-[17px] w-[17px] shrink-0 text-white/60" />
                        <input
                            {...search.inputProps}
                            ref={inputRef}
                            aria-label="Buscar productos"
                            placeholder={placeholder}
                            className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-base font-medium tracking-tight text-white outline-none placeholder:text-white/60 focus-visible:outline-none"
                        />
                        {value && <SearchClearButton onClear={() => search.write('')} />}
                    </form>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cancelar búsqueda"
                        className="min-h-11 shrink-0 cursor-pointer px-2.5 text-[15px] font-medium tracking-tight text-white/70 transition-colors hover:text-white"
                    >
                        Cancelar
                    </button>
                </div>
            </div>
        </>
    );
}
