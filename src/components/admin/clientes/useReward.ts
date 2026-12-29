'use client';

import { useState } from 'react';
import { createDiscountCode, sendVipCouponEmail } from '@/app/admin/discount-actions';
import useToastMessage from '@/hooks/useToastMessage';
import { LOYALTY } from '@/lib/config/loyalty';
import { rewardCode, type TopBuyer } from '@/lib/orders/loyalty';

/** Crea el cupón de premio de un cliente y se lo manda por correo. Un cupón por ventana: reintentar no crea otro. */
export function useReward(customer: TopBuyer) {
    const toast = useToastMessage();
    const [code, setCode] = useState<string | null>(null);
    const [busy, setBusy] = useState<'create' | 'send' | null>(null);

    const create = async (): Promise<string | null> => {
        if (code) return code;
        const next = rewardCode(customer);
        const result = await createDiscountCode({
            code: next,
            description: `Premio por ${customer.totalJerseys} camisas para ${customer.name}`,
            discount_pct: LOYALTY.rewardPct,
            category_ids: [],
            league_ids: [],
            team_ids: [],
            max_uses: 1,
            active: true,
        });
        if (result.success === false) {
            toast.error(result.error);
            return null;
        }
        setCode(next);
        return next;
    };

    const run = async (step: 'create' | 'send', work: () => Promise<void>) => {
        setBusy(step);
        try {
            await work();
        } catch {
            toast.error('Se cortó la conexión. Probá de nuevo.');
        } finally {
            setBusy(null);
        }
    };

    return {
        code,
        busy,
        createOnly: () =>
            run('create', async () => {
                if (await create()) toast.success('Cupón creado');
            }),
        send: () =>
            run('send', async () => {
                const ready = await create();
                if (!ready) return;
                const result = await sendVipCouponEmail({
                    customerName: customer.name,
                    customerEmail: customer.email,
                    couponCode: ready,
                    discountPct: LOYALTY.rewardPct,
                    totalJerseys: customer.totalJerseys,
                });
                if (result.success) toast.success(`Cupón enviado a ${customer.email}`);
                else toast.error('El cupón quedó creado, pero el correo no salió. Probá enviarlo otra vez.');
            }),
    };
}
