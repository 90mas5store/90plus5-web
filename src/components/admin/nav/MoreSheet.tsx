'use client';

import Link from 'next/link';
import Sheet from '@/components/admin/ui/Sheet';
import { ADMIN_PAGES, isPageActive, tabHref, type AdminPage } from './adminNav';
import SignOutButton from './SignOutButton';

interface MoreSheetProps {
    pathname: string;
    tab: string | null;
    userEmail?: string;
    onClose: () => void;
}

const itemClass = (active: boolean) =>
    `flex min-h-11 items-center rounded-xl px-2 text-sm transition-colors active:scale-[0.98] ${
        active ? 'bg-white font-extrabold text-black' : 'font-medium text-neutral-400 hover:bg-white/5 hover:text-white'
    }`;

/** Todas las pantallas del panel en el celular, cada una con sus subpáginas. */
export default function MoreSheet({ pathname, tab, userEmail, onClose }: MoreSheetProps) {
    const isTabActive = (page: AdminPage, key: string) => isPageActive(page, pathname) && (tab ?? page.tabs?.[0].key) === key;
    return (
        <Sheet title="Menú" onClose={onClose} footer={<SignOutButton />}>
            <nav aria-label="Todas las pantallas" className="overflow-y-auto overscroll-contain px-5">
                <ul className="divide-y divide-white/[0.06]">
                    {ADMIN_PAGES.map((page) => {
                        const Icon = page.icon;
                        const active = isPageActive(page, pathname);
                        return (
                            <li key={page.href} className="py-1">
                                <Link href={page.href} onClick={onClose} className="flex min-h-11 items-center gap-2.5 text-sm font-bold text-white">
                                    <Icon aria-hidden className={`h-4 w-4 shrink-0 ${active ? 'text-primary' : 'text-neutral-400'}`} />
                                    {page.label}
                                </Link>
                                {page.tabs && (
                                    <div className="grid grid-cols-3 gap-x-1">
                                        {page.tabs.map(({ key, label }) => (
                                            <Link key={key} href={tabHref(page, key)} onClick={onClose} aria-current={isTabActive(page, key) ? 'page' : undefined} className={itemClass(isTabActive(page, key))}>
                                                {label}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
                {userEmail && <p className="truncate border-t border-white/[0.06] py-3 text-xs text-neutral-400">{userEmail}</p>}
            </nav>
        </Sheet>
    );
}
