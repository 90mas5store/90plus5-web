'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { MoreHorizontal, type LucideIcon } from 'lucide-react';
import { BOTTOM_PAGES, isPageActive } from '@/components/admin/nav/adminNav';
import MoreSheet from '@/components/admin/nav/MoreSheet';

const ITEM = 'flex h-full flex-1 select-none flex-col items-center justify-center gap-1 transition-transform duration-100 active:scale-95';

function ItemContent({ icon: Icon, label, active }: { icon: LucideIcon; label: string; active: boolean }) {
    return (
        <>
            <span className={`rounded-xl px-3.5 py-1 transition-colors ${active ? 'bg-white/[0.12] text-white' : 'text-neutral-400'}`}>
                <Icon aria-hidden className="h-5 w-5" />
            </span>
            <span className={`text-[11px] leading-none ${active ? 'font-bold text-white' : 'font-medium text-neutral-400'}`}>{label}</span>
        </>
    );
}

function BottomNav({ userEmail }: { userEmail?: string }) {
    const pathname = usePathname() ?? '';
    const tab = useSearchParams().get('tab');
    const [open, setOpen] = useState(false);
    const onMainPage = BOTTOM_PAGES.some((page) => isPageActive(page, pathname));

    return (
        <>
            <nav
                aria-label="Panel"
                className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-[#07080a]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl md:hidden"
            >
                <div className="flex h-16 items-center px-1">
                    {BOTTOM_PAGES.map((page) => {
                        const active = isPageActive(page, pathname);
                        return (
                            <Link key={page.href} href={page.href} aria-current={active ? 'page' : undefined} className={ITEM}>
                                <ItemContent icon={page.icon} label={page.short ?? page.label} active={active} />
                            </Link>
                        );
                    })}
                    <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog" className={ITEM}>
                        <ItemContent icon={MoreHorizontal} label="Más" active={!onMainPage} />
                    </button>
                </div>
            </nav>
            {open && <MoreSheet pathname={pathname} tab={tab} userEmail={userEmail} onClose={() => setOpen(false)} />}
        </>
    );
}

export default function AdminBottomNav(props: { userEmail?: string }) {
    return (
        <Suspense fallback={null}>
            <BottomNav {...props} />
        </Suspense>
    );
}
