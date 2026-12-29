'use client';

import { Search } from 'lucide-react';
import { openAdminSearch } from '@/components/admin/nav/openSearch';

export default function AdminMobileHeader() {
    return (
        <header className="z-40 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-black/85 pl-3.5 pr-2 backdrop-blur-xl md:hidden">
            <span className="text-base font-black tracking-tight text-white">
                90+5 <span className="text-primary">ADMIN</span>
            </span>
            <button
                type="button"
                onClick={openAdminSearch}
                className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-neutral-300 transition-colors hover:text-white active:scale-[0.98]"
            >
                <Search aria-hidden className="h-4 w-4 shrink-0" />
                Buscar
            </button>
        </header>
    );
}
