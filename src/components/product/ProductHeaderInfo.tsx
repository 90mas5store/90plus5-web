'use client';

import MatchNotice from '@/components/product/MatchNotice';
import TeamLogo from '@/components/TeamLogo';
import { CustomizerProduct, SelectedOption } from '@/types/productCustomizer';
import type { LiveMatchData } from '@/hooks/useLiveMatches';

interface ProductHeaderInfoProps {
    producto: CustomizerProduct;
    precioConRecargo: number;
    precioOriginalActual: { price: number; active: boolean } | null;
    tallaSeleccionada: SelectedOption | null;
    liveMatch: LiveMatchData | null;
    showLiveBanner: boolean;
}

export default function ProductHeaderInfo({
    producto,
    precioConRecargo,
    precioOriginalActual,
    tallaSeleccionada,
    liveMatch,
    showLiveBanner,
}: ProductHeaderInfoProps) {
    const hasDiscount =
        precioOriginalActual?.active &&
        precioOriginalActual.price > precioConRecargo &&
        precioConRecargo > 0;

    const discountAmount = hasDiscount ? precioOriginalActual.price - precioConRecargo : 0;
    const discountPercent = hasDiscount
        ? Math.round((discountAmount / precioOriginalActual.price) * 100)
        : 0;

    return (
        <div className="flex flex-col gap-3.5">
            {liveMatch && producto.team_id && <MatchNotice match={liveMatch} teamId={producto.team_id} />}

            {/* Nivel 1: Escudo + Título limpio + Subtítulo editorial sin cajas innecesarias */}
            <div className="flex items-center gap-3.5">
                {producto.logoEquipo && (
                    <div className="shrink-0 transition-transform duration-300 drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)] hover:scale-105">
                        <div className="lg:hidden">
                            <TeamLogo src={producto.logoEquipo} alt={producto.equipo} size={46} />
                        </div>
                        <div className="hidden lg:block">
                            <TeamLogo src={producto.logoEquipo} alt={producto.equipo} size={54} />
                        </div>
                    </div>
                )}

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        {/* H1 = equipo + modelo: el nombre completo que la gente busca en Google */}
                        <h1 className="text-2xl lg:text-[28px] xl:text-[32px] font-black tracking-tight text-white leading-[1.08] drop-shadow-sm">
                            {producto.equipo}
                            {producto.modelo && (
                                <>
                                    <span className="sr-only"> · </span>
                                    <span className="block mt-1 text-xs sm:text-[13px] leading-snug font-bold text-primary tracking-wider uppercase">
                                        {producto.modelo}
                                    </span>
                                </>
                            )}
                        </h1>
                        {/* Solo mostrar indicador puntual si es tendencia manual sin marcador liveMatch */}
                        {showLiveBanner && !liveMatch && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-red-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                                <span>En vivo</span>
                            </span>
                        )}
                    </div>

                    {producto.season && (
                        <p className="mt-0.5 text-xs sm:text-[13px] leading-snug font-mono font-semibold text-white/75 tabular-nums">
                            {producto.season}
                        </p>
                    )}
                </div>
            </div>

            {/* Nivel 2: Precio */}
            <div className="flex items-baseline justify-between gap-3 flex-wrap pt-2.5 border-t border-white/[0.07]">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                    {precioConRecargo > 0 ? (
                        <>
                            <div className="inline-flex items-baseline gap-1 text-2xl sm:text-[26px] xl:text-[30px] font-black text-white tracking-tight">
                                <span className="text-base sm:text-lg font-bold text-amber-400">
                                    L
                                </span>
                                <span className="font-mono tabular-nums">
                                    {precioConRecargo.toLocaleString('es-HN', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                </span>
                            </div>

                            {hasDiscount && (
                                <div className="flex items-baseline gap-1.5">
                                    <span className="text-white/60 line-through text-xs sm:text-sm font-mono tabular-nums">
                                        L {precioOriginalActual.price.toLocaleString('es-HN')}
                                    </span>
                                    <span className="text-xs font-extrabold text-emerald-400 tabular-nums">
                                        -{discountPercent}%
                                    </span>
                                </div>
                            )}

                            {tallaSeleccionada?.additional_cost ? (
                                <span className="text-xs text-amber-400/90 font-mono font-medium">
                                    (+L{tallaSeleccionada.additional_cost} talla{' '}
                                    {tallaSeleccionada.label})
                                </span>
                            ) : null}
                        </>
                    ) : (
                        <span className="text-xl sm:text-2xl font-bold text-white">Consultar</span>
                    )}
                </div>
            </div>
        </div>
    );
}
