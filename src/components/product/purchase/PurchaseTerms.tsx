'use client';

import Link from 'next/link';
import Disclosure from '@/components/ui/Disclosure';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { useArrivalWindow } from '@/hooks/useArrivalWindow';
import { calcDeposit, formatLeadTime } from '@/lib/config/orderPolicy';
import { EXCHANGE_POLICY } from '@/lib/config/site';
import { formatPrice } from '@/lib/products/price';

interface PurchaseTermsProps {
    price: number;
    /** Lleva nombre o número: no admite cambio de talla. */
    isPersonalized: boolean;
}

/** Lo que el cliente necesita saber antes de agregar: cuánto paga hoy, cuándo llega y si puede cambiarlo. */
export default function PurchaseTerms({ price, isPersonalized }: PurchaseTermsProps) {
    const policy = useOrderPolicy();
    const arrival = useArrivalWindow();

    const deposit = `L ${formatPrice(calcDeposit(price, policy))}`;
    const arrivalText = arrival ?? `en ${formatLeadTime(policy)}`;
    const exchangeText = isPersonalized ? 'Sin cambio de talla' : `${EXCHANGE_POLICY.sizeChangeDays} días para cambiar talla`;

    const rows = [
        {
            label: 'Hoy pagás',
            value: deposit,
            detail: `${policy.depositPercent}% de anticipo, más tu envío. El resto, cuando llega.`,
        },
        {
            label: 'Llega',
            value: arrivalText,
            detail: 'Es por encargo: fecha estimada si pedís hoy.',
        },
        {
            label: 'Cambios',
            value: exchangeText,
            detail: isPersonalized
                ? 'Lleva nombre o número: se hace solo para vos. Los defectos de fábrica sí se cubren.'
                : 'Con nombre o número no tiene cambio, salvo defecto de fábrica.',
        },
    ];

    return (
        <div className="border-t border-white/[0.07] pt-2">
            <Disclosure
                summary={
                    <>
                        <span className="block text-xs sm:text-[13px] text-white tabular-nums">
                            Hoy pagás <strong>{deposit}</strong> · Llega <strong>{arrivalText}</strong>
                        </span>
                        <span className="block mt-0.5 text-xs text-white/65">{exchangeText} · Ver condiciones</span>
                    </>
                }
            >
                <dl className="mt-3 divide-y divide-white/[0.06]">
                    {rows.map(({ label, value, detail }) => (
                        <div key={label} className="grid grid-cols-[4.75rem_1fr] gap-x-3 py-2.5 first:pt-0">
                            <dt className="text-xs text-white/55">{label}</dt>
                            <dd className="min-w-0">
                                <span className="block text-xs sm:text-[13px] font-bold text-white tabular-nums">{value}</span>
                                <span className="block mt-0.5 text-[11px] leading-snug text-white/55">{detail}</span>
                            </dd>
                        </div>
                    ))}
                </dl>
                <Link
                    href={EXCHANGE_POLICY.href}
                    className="inline-block py-1 text-[11px] font-semibold text-white/65 underline underline-offset-2 hover:text-white transition-colors"
                >
                    Ver política de envíos y cambios
                </Link>
            </Disclosure>
        </div>
    );
}
