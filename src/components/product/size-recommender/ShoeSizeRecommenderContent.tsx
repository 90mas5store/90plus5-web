"use client";

import React, { useMemo } from "react";
import { Ruler, Footprints, Info, Check } from "lucide-react";
import { AudienceGender, FitPreference } from "@/lib/utils/sizeRecommender";
import {
  ADULT_SHOE_SIZE_TABLE,
  WOMEN_SHOE_SIZE_TABLE,
  KIDS_SHOE_SIZE_TABLE,
  convertShoeSizeLabel,
  recommendShoeSizeByCm,
} from "@/lib/utils/shoeSizes";

interface ShoeSizeRecommenderContentProps {
  activeTab: "calculator" | "table";
  audienceGender: AudienceGender;
  footLengthCm: number;
  setFootLengthCm: (val: number) => void;
  fitPreference: FitPreference;
  setFitPreference: (val: FitPreference) => void;
  brandName?: string | null;
  availableSizes: string[];
  onSelectSize: (sizeLabel: string) => void;
  onClose: () => void;
}

export default function ShoeSizeRecommenderContent({
  activeTab,
  audienceGender,
  footLengthCm,
  setFootLengthCm,
  fitPreference,
  setFitPreference,
  brandName,
  availableSizes,
  onSelectSize,
  onClose,
}: ShoeSizeRecommenderContentProps) {
  const footRange =
    audienceGender === "kid"
      ? { min: 16.5, max: 24.5 }
      : audienceGender === "woman"
      ? { min: 21.5, max: 27.0 }
      : { min: 22.5, max: 30.5 };

  const shoeRecommendation = useMemo(() => {
    return recommendShoeSizeByCm({
      footLengthCm,
      audienceGender,
      brandName,
      fitPreference,
      availableSizes,
    });
  }, [footLengthCm, audienceGender, brandName, fitPreference, availableSizes]);

  const isSizeAvailable = useMemo(() => {
    if (!availableSizes.length) return true;
    return availableSizes.some((s) => {
      const conv = convertShoeSizeLabel(s, "US", audienceGender, brandName);
      return (
        conv.usLabel.toLowerCase() === shoeRecommendation.recommendedUs.toLowerCase() ||
        conv.euLabel.toLowerCase() === shoeRecommendation.recommendedEu.toLowerCase() ||
        s.trim().toLowerCase() === shoeRecommendation.recommendedCanonical.toLowerCase()
      );
    });
  }, [availableSizes, audienceGender, brandName, shoeRecommendation]);

  if (activeTab === "calculator") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
        <div className="space-y-4">
          <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-white/75 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>¿Cómo medir tu pie en 30 segundos?</span>
            </div>
            <ol className="list-decimal list-inside text-[11px] text-white/60 space-y-0.5 leading-relaxed">
              <li>Apoyá el talón contra la pared sobre una hoja de papel.</li>
              <li>Marcá con un lápiz hasta donde llega tu dedo más largo.</li>
              <li>Medí la distancia con regla o cinta en centímetros.</li>
            </ol>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-white/80 flex items-center gap-1.5">
                <Footprints className="w-3.5 h-3.5 text-primary" /> Largo de tu pie
              </label>
              <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/25 tabular-nums">
                {footLengthCm.toFixed(1)} cm
              </span>
            </div>
            <input
              type="range"
              min={footRange.min}
              max={footRange.max}
              step={0.5}
              value={Math.min(Math.max(footLengthCm, footRange.min), footRange.max)}
              onChange={(e) => setFootLengthCm(Number(e.target.value))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <div className="flex justify-between text-[10px] text-white/40 mt-1 font-mono tabular-nums">
              <span>{footRange.min} cm</span>
              <span>{((footRange.min + footRange.max) / 2).toFixed(1)} cm</span>
              <span>{footRange.max} cm</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/80 mb-1.5">
              ¿Cómo preferís el calce?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "tight" as const, title: "Exacto", sub: "Al pie" },
                { id: "normal" as const, title: "Cómodo", sub: "Recomendado" },
                { id: "loose" as const, title: "Holgado", sub: "Pie ancho" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFitPreference(opt.id)}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer active:scale-95 ${
                    fitPreference === opt.id
                      ? "bg-primary/20 border-primary text-white shadow-sm ring-1 ring-primary/40"
                      : "bg-white/[0.03] border-white/10 text-white/60 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <div className="text-xs font-bold leading-tight">{opt.title}</div>
                  <div className="text-[10px] text-white/40 mt-0.5">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/15 relative overflow-hidden space-y-4">
          <div className="space-y-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
              Tu equivalencia ideal
            </span>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-black/50 border border-white/10 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                  Talla US
                </div>
                <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-white mt-0.5">
                  {shoeRecommendation.recommendedUs}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                  Talla EU
                </div>
                <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-white mt-0.5">
                  {shoeRecommendation.recommendedEu}
                </div>
              </div>
            </div>

            <div className="h-px bg-gradient-to-r from-primary/50 to-transparent" />

            <p className="text-xs text-white/85 leading-relaxed">
              {shoeRecommendation.explanation}
            </p>
            <p className="text-[11px] text-white/55 leading-relaxed flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>{shoeRecommendation.brandTip}</span>
            </p>
          </div>

          <button
            type="button"
            disabled={!isSizeAvailable}
            onClick={() => {
              if (isSizeAvailable) {
                onSelectSize(shoeRecommendation.recommendedCanonical);
                onClose();
              }
            }}
            className={`w-full py-3.5 px-4 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 ${
              isSizeAvailable
                ? "bg-primary text-white hover:brightness-110 shadow-[0_8px_25px_rgba(229,9,20,0.35)] cursor-pointer"
                : "bg-white/[0.05] text-white/30 cursor-not-allowed border border-white/5"
            }`}
          >
            <Check className="w-4 h-4" />
            {isSizeAvailable
              ? `Elegir ${shoeRecommendation.recommendedUs} US (${shoeRecommendation.recommendedEu} EU)`
              : `Talla ${shoeRecommendation.recommendedUs} US no disponible`}
          </button>
        </div>
      </div>
    );
  }

  const tableRows =
    audienceGender === "kid"
      ? KIDS_SHOE_SIZE_TABLE.map((r) => ({ us: r.usKid, eu: r.eu, cm: r.cm }))
      : (audienceGender === "woman" ? WOMEN_SHOE_SIZE_TABLE : ADULT_SHOE_SIZE_TABLE).map(
          (r) => ({
            us: audienceGender === "woman" ? r.usWomen : r.usMen,
            eu: r.eu,
            cm: r.cm,
          })
        );

  return (
    <div className="space-y-3">
      <p className="text-xs text-white/70">
        Equivalencia directa entre numeración <strong>US</strong>,{" "}
        <strong>Europea (EU)</strong> y medida en <strong>centímetros (CM)</strong>. Tocá
        cualquier fila disponible para elegirla:
      </p>

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/40 max-h-[340px]">
        <table className="w-full text-left text-xs">
          <thead className="relative bg-[#12141c] text-white/60 font-bold uppercase tracking-wider text-[10px] border-b border-white/10">
            <tr>
              <th className="p-2.5">Talla US</th>
              <th className="p-2.5">Talla EU</th>
              <th className="p-2.5">Medida (CM)</th>
              <th className="p-2.5 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 font-mono">
            {tableRows.map((row) => {
              const isRec = row.us === shoeRecommendation.recommendedUs;
              const matchedAvail = availableSizes.find((s) => {
                const c = convertShoeSizeLabel(s, "US", audienceGender, brandName);
                return (
                  c.usLabel.toLowerCase() === row.us.toLowerCase() ||
                  c.euLabel.toLowerCase() === row.eu.toLowerCase()
                );
              });
              const canPick = availableSizes.length === 0 || Boolean(matchedAvail);

              return (
                <tr
                  key={`${row.us}-${row.eu}`}
                  onClick={() => {
                    if (canPick) {
                      onSelectSize(matchedAvail || row.us);
                      onClose();
                    }
                  }}
                  className={`transition-colors ${
                    isRec
                      ? "bg-primary/20 text-white font-bold"
                      : canPick
                      ? "hover:bg-white/[0.06] text-white/85 cursor-pointer"
                      : "opacity-40 text-white/40"
                  }`}
                >
                  <td className="p-2.5 font-bold">
                    <span>{row.us} US</span>
                    {isRec && (
                      <span className="ml-1.5 text-[9px] font-sans text-primary font-black uppercase">
                        Ideal
                      </span>
                    )}
                  </td>
                  <td className="p-2.5">{row.eu} EU</td>
                  <td className="p-2.5">{row.cm.toFixed(1)} cm</td>
                  <td className="p-2.5 text-right font-sans">
                    {canPick ? (
                      <span className="text-[10px] font-bold text-emerald-400">
                        Elegir →
                      </span>
                    ) : (
                      <span className="text-[10px] text-white/30">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
