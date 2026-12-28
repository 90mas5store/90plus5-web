"use client";

import { useState, useEffect, useMemo } from "react";
import type { LiveGoalAlert } from "@/hooks/useLiveMatches";
import { MarqueeBarSettings, DEFAULT_MARQUEE_SETTINGS } from "@/lib/marqueeSettings";
import { formatCutoff, getNextCutoff } from "@/lib/config/orderCycle";
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { fillPolicyVariables } from '@/lib/config/orderPolicy';

interface HomeTrustBarProps {
    settings?: MarqueeBarSettings;
}

/**
 * Barra de avisos en movimiento, separados por "·". Se pausa al pasar el mouse
 * o tocarla y queda quieta si el dispositivo pide reducir movimiento.
 */
export default function HomeTrustBar({ settings = DEFAULT_MARQUEE_SETTINGS }: HomeTrustBarProps) {
    const policy = useOrderPolicy();
    const [goalAlert, setGoalAlert] = useState<LiveGoalAlert | null>(null);

    // ⚽ Escuchar evento global de goles en vivo ('matchday:goal')
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const handleGoal = (e: Event) => {
            const customEvent = e as CustomEvent<LiveGoalAlert>;
            if (customEvent.detail) {
                setGoalAlert(customEvent.detail);
                clearTimeout(timeoutId);
                // La alerta de gol se mantiene activa por 45 segundos
                timeoutId = setTimeout(() => {
                    setGoalAlert(null);
                }, 45000);
            }
        };

        window.addEventListener("matchday:goal", handleGoal);
        return () => {
            window.removeEventListener("matchday:goal", handleGoal);
            clearTimeout(timeoutId);
        };
    }, []);

    // Calcular próximo día de cierre
    const nextCutoffText = useMemo(() => formatCutoff(getNextCutoff(policy)), [policy]);

    // Alertas activas procesadas con reemplazo de variables si aplica
    const activeAlerts = useMemo(() => {
        const sourceItems = (settings?.items && settings.items.length > 0)
            ? settings.items
            : DEFAULT_MARQUEE_SETTINGS.items;

        return sourceItems
            .filter((item) => item.active !== false)
            .map((item) => {
                let processedText = fillPolicyVariables(item.text || "", policy);

                if (settings?.autoCalculateCutoff !== false) {
                    processedText = processedText.replace(/\{proximo_cierre\}|\{auto_cutoff\}/gi, nextCutoffText);
                }

                return {
                    id: item.id,
                    highlight: item.highlight,
                    text: processedText,
                };
            });
    }, [settings, nextCutoffText, policy]);

    // Velocidad configurable desde el admin (segundos por vuelta)
    const durationSeconds = settings?.speedSeconds || 32;

    // Si está desactivada por el admin y no hay un gol en vivo, no mostrar
    if (!settings?.enabled && !goalAlert) {
        return null;
    }

    if (activeAlerts.length === 0 && !goalAlert) {
        return null;
    }

    return (
        <section
            aria-label="Avisos y garantías de 90+5 Store"
            className="relative z-20 border-b border-white/[0.08] bg-[#0c0d12] select-none"
            style={{ paddingTop: "var(--header-height, 4.5rem)" }}
        >
            <div className={`w-full ${goalAlert ? "bg-red-950" : "bg-primary/[0.08]"}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 sm:h-9 flex items-center overflow-hidden motion-reduce:overflow-x-auto scrollbar-none">
                    {goalAlert ? (
                        <p className="flex w-full min-w-0 items-center gap-2 text-xs whitespace-nowrap text-white">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                            <span className="font-black uppercase">Gol</span>
                            <span className="text-[#FFD700] font-bold">
                                {goalAlert.scoringPlayer || goalAlert.scoringTeam} {goalAlert.minute ? `(${goalAlert.minute})` : ""}
                            </span>
                            <span className="text-white/80">·</span>
                            <span className="min-w-0 truncate text-white/90 font-bold">
                                {goalAlert.homeTeam} {goalAlert.homeScore} - {goalAlert.awayScore} {goalAlert.awayTeam}
                            </span>
                        </p>
                    ) : (
                        // Cinta en movimiento: dos copias idénticas, la animación recorre -50%.
                        // Se pausa al pasar el mouse o tocarla; con "reducir movimiento" queda quieta
                        // (solo la primera copia, deslizable con el dedo).
                        <div
                            className="animate-marquee"
                            style={{ animationDuration: `${durationSeconds}s` }}
                        >
                            {[0, 1].map((copy) => (
                                <ul
                                    key={copy}
                                    aria-hidden={copy === 1 ? true : undefined}
                                    className={`flex items-center shrink-0 text-xs whitespace-nowrap ${copy === 1 ? "motion-reduce:hidden" : ""}`}
                                >
                                    {activeAlerts.map((item) => (
                                        <li key={item.id} className="flex items-center shrink-0">
                                            <span className="text-white/85">
                                                {item.highlight && (
                                                    <span className="font-bold text-white">{item.highlight}: </span>
                                                )}
                                                {item.text}
                                            </span>
                                            <span aria-hidden="true" className="text-white/50 px-3 sm:px-4">·</span>
                                        </li>
                                    ))}
                                </ul>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
