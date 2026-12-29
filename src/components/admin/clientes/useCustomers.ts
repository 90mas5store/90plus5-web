'use client';

import { useCallback, useEffect, useState } from 'react';
import type { TopBuyer } from '@/lib/orders/loyalty';

export function useCustomers() {
    const [customers, setCustomers] = useState<TopBuyer[]>([]);
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

    const load = useCallback(async () => {
        setState('loading');
        try {
            const response = await fetch('/api/admin/reports/top-buyers');
            if (!response.ok) throw new Error(String(response.status));
            setCustomers(await response.json());
            setState('ready');
        } catch {
            setState('failed');
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    return { customers, state, load };
}
