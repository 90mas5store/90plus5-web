'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { ADMIN_SECTIONS, isPageActive } from '@/components/admin/nav/adminNav';
import { openAdminSearch } from '@/components/admin/nav/openSearch';
import SignOutButton from '@/components/admin/nav/SignOutButton';
import { SECONDARY } from '@/components/admin/surfaces';
import { LABEL } from '@/components/admin/ui/styles';

/** Menú de la computadora. En el celular lo reemplaza la barra de abajo, con las mismas pantallas. */
export default function AdminSidebar({ userEmail }: { userEmail?: string }) {
    const pathname = usePathname() ?? '';
    return (
        <aside className="fixed bottom-0 left-0 top-0 z-50 hidden w-72 flex-col border-r border-white/[0.08] bg-black p-5 md:flex">
            <p className="mb-4 px-3 text-xl font-black tracking-tight text-white">
                90+5 <span className="text-primary">ADMIN</span>
            </p>
            <button type="button" onClick={openAdminSearch} className={`${SECONDARY} mb-4 min-h-11 w-full !justify-start`}>
                <Search aria-hidden className="h-4 w-4 shrink-0" />
                Buscar
                <kbd className="ml-auto font-sans text-[11px] text-neutral-500">Ctrl K</kbd>
            </button>
            <nav aria-label="Panel" className="flex-1 space-y-4 overflow-y-auto">
                {ADMIN_SECTIONS.map((section) => (
                    <div key={section.title}>
                        <p className={`${LABEL} mb-1.5 px-3`}>{section.title}</p>
                        {section.pages.map((page) => {
                            const active = isPageActive(page, pathname);
                            const Icon = page.icon;
                            return (
                                <Link
                                    key={page.href}
                                    href={page.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                                        active ? 'bg-white font-extrabold text-black' : 'font-semibold text-neutral-300 hover:bg-white/5 hover:text-white'
                                    }`}
                                >
                                    <Icon aria-hidden className="h-4 w-4 shrink-0" />
                                    {page.label}
                                </Link>
                            );
                        })}
                    </div>
                ))}
            </nav>
            <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
                {userEmail && <p className="truncate px-3 text-xs text-neutral-400">{userEmail}</p>}
                <SignOutButton />
            </div>
        </aside>
    );
}
