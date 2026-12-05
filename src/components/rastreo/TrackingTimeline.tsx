"use client";

import { CheckCircle2, ShieldCheck, MapPin } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { TrackingHistoryItem, TrackingStatus } from "./TrackingTypes";

interface TrackingTimelineProps {
    history: TrackingHistoryItem[];
    currentStatus: TrackingStatus;
    location: string;
}

function daysBetween(dateA: string, dateB: string): number {
    const msPerDay = 1000 * 60 * 60 * 24;
    return Math.floor((new Date(dateB).getTime() - new Date(dateA).getTime()) / msPerDay);
}

function formatDays(days: number): string {
    if (days <= 0) return "Mismo día";
    if (days === 1) return "1 día";
    return `${days} días`;
}

export default function TrackingTimeline({
    history,
    currentStatus,
    location,
}: TrackingTimelineProps) {
    const reversedHistory = [...history].reverse();

    return (
        <section className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-xl relative overflow-hidden space-y-5">
            {/* Specular hairline superior */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            <div className="flex items-baseline justify-between gap-2 pb-3.5 border-b border-white/[0.06]">
                <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                    Bitácora del Pedido
                </h3>
                <span className="text-xs text-white/45 font-mono">
                    {history.length} {history.length === 1 ? "actualización" : "actualizaciones"}
                </span>
            </div>

            {/* Timeline limpio directamente sobre la superficie (cero cajas por hito) */}
            <div className="relative pl-1">
                {reversedHistory.map((entry, idx) => {
                    const isLatest = idx === 0;
                    const isCurrent = entry.status_id === currentStatus.code;
                    const nextEntry = reversedHistory[idx + 1];
                    const elapsed = nextEntry ? daysBetween(nextEntry.date, entry.date) : null;

                    return (
                        <div key={idx} className="relative pb-5 last:pb-0">
                            {idx < reversedHistory.length - 1 && (
                                <div className="absolute left-[9px] top-[22px] bottom-0 w-px bg-white/[0.09]" />
                            )}

                            <div className="flex items-start gap-3.5">
                                <div className="relative shrink-0 mt-0.5">
                                    {isLatest && isCurrent ? (
                                        <div className="w-5 h-5 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center">
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                                        </div>
                                    ) : (
                                        <div className="w-5 h-5 rounded-full flex items-center justify-center">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400/80" />
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                                        <p
                                            className={`text-xs sm:text-sm tracking-tight ${
                                                isLatest ? "font-extrabold text-white" : "font-semibold text-white/75"
                                            }`}
                                        >
                                            {entry.label.replace(/^\d+\.\s*/, "")}
                                        </p>
                                        {elapsed !== null && elapsed > 0 && (
                                            <span className="text-[11px] font-mono text-white/35">
                                                +{formatDays(elapsed)}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-white/45 mt-0.5 font-mono">
                                        {formatDate(entry.date, true)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Footer logístico limpio (cero cajas anidadas) */}
            <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <span className="block font-bold text-white/90">Destino</span>
                        <span className="text-white/50 text-[11px] block truncate">{location || "Honduras"}</span>
                    </div>
                </div>

                <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <span className="block font-bold text-white/90">Control de calidad</span>
                        <span className="text-white/50 text-[11px]">Revisión de costuras y dorsal antes de enviar</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
