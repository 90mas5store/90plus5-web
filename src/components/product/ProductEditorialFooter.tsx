'use client';

import { Truck, ShieldCheck, Lock } from 'lucide-react';
import Disclosure from '@/components/ui/Disclosure';
import type { ProductDetail } from '@/lib/config/productDetails';
import { useOrderPolicy } from '@/context/OrderPolicyContext';

interface ProductEditorialFooterProps {
    descripcion?: string | null;
    detalles?: ProductDetail[];
    isShoe?: boolean;
}

export default function ProductEditorialFooter({
    descripcion,
    detalles = [],
    isShoe = false,
}: ProductEditorialFooterProps) {
    const policy = useOrderPolicy();
    return (
        <section className="relative rounded-2xl bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] p-4 sm:p-5 overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

            {(descripcion || detalles.length > 0) && (
                <div className="pb-2 mb-4 border-b border-white/[0.06] text-white/70 text-xs sm:text-sm leading-relaxed">
                    <Disclosure
                        summary={
                            <span className="text-sm font-bold text-white">
                                {isShoe ? 'Detalles del modelo' : 'Detalles y cuidado'}
                            </span>
                        }
                    >
                        <div className="pt-1 pb-2">
                            {descripcion && <p className="whitespace-pre-line">{descripcion}</p>}
                            {detalles.length > 0 && (
                                <dl className={`divide-y divide-white/[0.06] ${descripcion ? 'mt-3 border-t border-white/[0.06]' : ''}`}>
                                    {detalles.map(({ label, text }) => (
                                        <div key={label} className="py-2.5 last:pb-0 sm:grid sm:grid-cols-[9.5rem_1fr] sm:gap-4">
                                            <dt className="font-bold text-white">{label}</dt>
                                            <dd>{text}</dd>
                                        </div>
                                    ))}
                                </dl>
                            )}
                        </div>
                    </Disclosure>
                </div>
            )}

            {/* 3 Sellos de Confianza en una sola superficie limpia (cero subcajas ni íconos en cajitas) */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 divide-x divide-white/[0.06]">
                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-2.5 pr-1">
                    <Truck className="w-4 h-4 text-white/60 shrink-0 sm:mt-0.5" />
                    <div className="min-w-0">
                        <span className="block text-[11px] font-bold text-white leading-tight">
                            Envíos a HN
                        </span>
                        <span className="block text-[10px] text-white/45 mt-0.5 leading-tight">
                            Con rastreo
                        </span>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-2.5 pl-3 pr-1">
                    <ShieldCheck className="w-4 h-4 text-white/60 shrink-0 sm:mt-0.5" />
                    <div className="min-w-0">
                        <span className="block text-[11px] font-bold text-white leading-tight">
                            Revisión previa
                        </span>
                        <span className="block text-[10px] text-white/45 mt-0.5 leading-tight">
                            Antes del envío
                        </span>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-2.5 pl-3">
                    <Lock className="w-4 h-4 text-white/60 shrink-0 sm:mt-0.5" />
                    <div className="min-w-0">
                        <span className="block text-[11px] font-bold text-white leading-tight">
                            Pago Seguro
                        </span>
                        <span className="block text-[10px] text-white/45 mt-0.5 leading-tight">
                            {`${policy.depositPercent}% hoy, resto al llegar`}
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
