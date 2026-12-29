'use client';

import { useRouter } from 'next/navigation';
import { CARD } from '@/components/admin/surfaces';
import { LoadFailed } from '@/components/admin/ui/ListState';

export default function OrderLoadFailed() {
    const router = useRouter();
    return (
        <section className={CARD}>
            <LoadFailed onRetry={() => router.refresh()} />
        </section>
    );
}
