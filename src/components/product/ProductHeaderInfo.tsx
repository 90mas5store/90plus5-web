'use client';

import { Calendar } from 'lucide-react';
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

function getDeliveryEstimate(): string {
    const now = new Date();
    const day = now.getDate();
    const month = now.getMonth();
    const year = now.getFullYear();

    let cutoffDate = new Date(year, month, day);
    if (day <= 6) {
        cutoffDate = new Date(year, month, 6);
    } else if (day <= 16) {
        cutoffDate = new Date(year, month, 16);
    } else if (day <= 26) {
        cutoffDate = new Date(year, month, 26);
    } else {
        cutoffDate = new Date(year, month + 1, 6);
    }

    const start = new Date(cutoffDate);
    start.setDate(cutoffDate.getDate() + 21);

    const end = new Date(cutoffDate);
    end.setDate(cutoffDate.getDate() + 30);

    const fmt = new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'short' });
    return `Entrega est. ${fmt.format(start)} – ${fmt.format(end)}`;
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

    const deliveryEstimate = getDeliveryEstimate();

    const matchStatusLabel = liveMatch?.isFinished
        ? 'FINAL'
        : liveMatch?.isUpcoming
        ? 'PRÓXIMO'
        : liveMatch?.isHalftime
        ? 'ET'
        : liveMatch?.displayClock || (liveMatch?.minute ? `${liveMatch.minute}'` : 'EN VIVO');

    const statusDotClass = liveMatch?.isFinished
        ? 'bg-amber-400'
        : liveMatch?.isUpcoming
        ? 'bg-blue-400'
        : 'bg-red-500 animate-pulse';

    const statusTextClass = liveMatch?.isFinished
        ? 'text-amber-400'
        : liveMatch?.isUpcoming
        ? 'text-blue-400'
        : 'text-red-400';

    return (
        <div className="flex flex-col gap-3.5">
            {/* Franja contextual única de partido (sin píldoras anidadas ni texto duplicado) */}
            {liveMatch && (
                <div className="-mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-0.5 px-4 sm:px-6 py-2.5 bg-white/[0.025] border-b border-white/[0.07] flex items-center justify-between gap-3 text-[11px]">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotClass}`} />
                        <span className={`font-black tracking-wider uppercase shrink-0 ${statusTextClass}`}>
                            {matchStatusLabel}
                        </span>
                        <span className="text-white/25">·</span>
                        <span className="font-bold text-white/90 truncate">
                            {liveMatch.homeAbbr || liveMatch.homeTeam}{' '}
                            {liveMatch.isUpcoming ? (
                                <span className="text-white/45 font-medium mx-0.5">vs</span>
                            ) : (
                                <span className="font-mono text-white font-black mx-1 tabular-nums">
                                    {liveMatch.homeScore}–{liveMatch.awayScore}
                                </span>
                            )}
                            {liveMatch.awayAbbr || liveMatch.awayTeam}
                        </span>
                    </div>

                    {(liveMatch.leagueName || (liveMatch.isUpcoming && liveMatch.startTime)) && (
                        <span className="text-white/45 font-medium truncate shrink-0">
                            {liveMatch.isUpcoming && liveMatch.startTime
                                ? liveMatch.startTime
                                : liveMatch.leagueName}
                        </span>
                    )}
                </div>
            )}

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
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-red-400">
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

            {/* Nivel 2: Precio Ancla + Entrega limpia en tipografía pura (sin cápsula) */}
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
                                    <span className="text-white/40 line-through text-xs sm:text-sm font-mono tabular-nums">
                                        L {precioOriginalActual.price.toLocaleString('es-HN')}
                                    </span>
                                    <span className="text-[11px] font-extrabold text-emerald-400 tabular-nums">
                                        -{discountPercent}%
                                    </span>
                                </div>
                            )}

                            {tallaSeleccionada?.additional_cost ? (
                                <span className="text-[11px] text-amber-400/90 font-mono font-medium">
                                    (+L{tallaSeleccionada.additional_cost} talla{' '}
                                    {tallaSeleccionada.label})
                                </span>
                            ) : null}
                        </>
                    ) : (
                        <span className="text-xl sm:text-2xl font-bold text-white">Consultar</span>
                    )}
                </div>

                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-white/50 tracking-tight">
                    <Calendar className="w-3.5 h-3.5 text-white/40 shrink-0" />
                    <span>{deliveryEstimate}</span>
                </span>
            </div>
        </div>
    );
}
