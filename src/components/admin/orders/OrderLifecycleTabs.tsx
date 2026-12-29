'use client';

import { useTransition } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { normalizeOrderStatus, ORDER_STAGES } from '@/lib/config/orderStatus';
import type { StageCounts } from '@/lib/orders/stageCounts.server';

const ALL = { id: '', tab: 'Todos', label: 'Todos', statuses: [] as readonly string[] };

export default function OrderLifecycleTabs({ counts }: { counts: StageCounts }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const current = searchParams.get('status') || '';
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

    const select = (id: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (id) params.set('status', id);
        else params.delete('status');
        params.delete('page');
        startTransition(() => router.push(`${pathname}?${params.toString()}`));
    };

    return (
        <div
            role="tablist"
            aria-label="Etapas de los pedidos"
            className="grid grid-cols-4 lg:grid-cols-8 gap-1 bg-white/[0.04] p-1 rounded-xl sm:rounded-2xl border border-white/[0.06]"
        >
            {[ALL, ...ORDER_STAGES].map((stage) => {
                const statuses: readonly string[] = stage.statuses;
                const isActive = current === stage.id || (!!current && statuses.includes(normalizeOrderStatus(current)));
                const count = stage.id ? counts[stage.id as keyof StageCounts] : total;
                return (
                    <button
                        key={stage.id || 'todos'}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`${stage.label}: ${count}`}
                        onClick={() => select(stage.id)}
                        disabled={isPending}
                        className={`min-h-[48px] flex flex-col items-center justify-center rounded-lg sm:rounded-xl transition-all active:scale-[0.98] ${
                            isActive ? 'bg-white text-black shadow-xs' : 'text-neutral-300 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <span className="text-sm font-black font-mono leading-tight">{count}</span>
                        <span className={`text-[11px] sm:text-xs leading-tight ${isActive ? 'font-extrabold' : 'font-semibold'}`}>{stage.tab}</span>
                    </button>
                );
            })}
        </div>
    );
}
