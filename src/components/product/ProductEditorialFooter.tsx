'use client';

import { Truck, ShieldCheck, Lock } from 'lucide-react';

interface ProductEditorialFooterProps {
    descripcion?: string | null;
    isShoe?: boolean;
}

export default function ProductEditorialFooter({
    descripcion,
    isShoe = false,
}: ProductEditorialFooterProps) {
    return (
        <div className="relative space-y-3.5">
            {descripcion && (
                <div className="p-4 rounded-2xl bg-white/[0.03] backdrop-blur-md border border-white/[0.07] text-white/75 text-xs sm:text-sm leading-relaxed relative overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />
                    <span className="block text-[10px] font-bold uppercase tracking-widest text-white/45 mb-1.5">
                        {isShoe ? 'Detalles del modelo' : 'Detalles de la prenda'}
                    </span>
                    <p>{descripcion}</p>
                </div>
            )}

            {/* Banda de 3 Sellos de Confianza */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start text-center sm:text-left gap-1.5 sm:gap-2.5 p-3 sm:px-3.5 sm:py-3 rounded-2xl bg-white/[0.03] backdrop-blur-md border border-white/[0.07] hover:border-white/15 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                        <span className="block text-[11px] font-bold text-white leading-tight">
                            Envíos a toda HN
                        </span>
                        <span className="block text-[10px] text-white/50 mt-0.5 leading-tight">
                            Rastreo directo
                        </span>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start text-center sm:text-left gap-1.5 sm:gap-2.5 p-3 sm:px-3.5 sm:py-3 rounded-2xl bg-white/[0.03] backdrop-blur-md border border-white/[0.07] hover:border-white/15 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                        <span className="block text-[11px] font-bold text-white leading-tight">
                            Calidad Top
                        </span>
                        <span className="block text-[10px] text-white/50 mt-0.5 leading-tight">
                            {isShoe ? 'Acabados premium' : 'Detalles oficiales'}
                        </span>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start text-center sm:text-left gap-1.5 sm:gap-2.5 p-3 sm:px-3.5 sm:py-3 rounded-2xl bg-white/[0.03] backdrop-blur-md border border-white/[0.07] hover:border-white/15 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                        <Lock className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="min-w-0">
                        <span className="block text-[11px] font-bold text-white leading-tight">
                            Compra Segura
                        </span>
                        <span className="block text-[10px] text-white/50 mt-0.5 leading-tight">
                            Banca y tarjeta
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
