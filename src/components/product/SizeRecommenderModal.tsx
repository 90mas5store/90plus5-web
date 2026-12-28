"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "@/lib/motion";
import { X, Ruler, Footprints, Table, User, Baby } from "lucide-react";
import {
  AudienceGender,
  detectAudienceGender,
  FitPreference,
  WeightUnit,
} from "@/lib/utils/sizeRecommender";
import { useModalDialog } from "@/hooks/useModalDialog";
import { isShoeProduct } from "@/lib/utils/shoeSizes";
import ShoeSizeRecommenderContent from "@/components/product/size-recommender/ShoeSizeRecommenderContent";
import JerseySizeRecommenderContent from "@/components/product/size-recommender/JerseySizeRecommenderContent";

interface SizeRecommenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  genderRaw?: string | null;
  brandName?: string | null;
  versionName?: string | null;
  availableSizes?: string[];
  onSelectSize: (sizeLabel: string) => void;
}

export default function SizeRecommenderModal({
  isOpen,
  onClose,
  productName,
  categoryName,
  categorySlug,
  genderRaw,
  brandName,
  versionName,
  availableSizes = [],
  onSelectSize,
}: SizeRecommenderModalProps) {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"calculator" | "table">("calculator");
  const [audienceGender, setAudienceGender] = useState<AudienceGender>("man");
  const [heightCm, setHeightCm] = useState<number>(175);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("kg");
  const [weightInput, setWeightInput] = useState<string>("75");
  const [fitPreference, setFitPreference] = useState<FitPreference>("normal");
  const [childAgeYears, setChildAgeYears] = useState<number>(8);
  const [footLengthCm, setFootLengthCm] = useState<number>(26.5);

  const isShoe = useMemo(
    () =>
      isShoeProduct({
        categoryName,
        categorySlug,
        productName,
        availableSizes,
      }),
    [categoryName, categorySlug, productName, availableSizes]
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const dialogRef = useModalDialog<HTMLDivElement>(isOpen && mounted, onClose);

  useEffect(() => {
    if (isOpen) {
      const detected = detectAudienceGender(
        productName,
        categoryName,
        isShoe ? undefined : availableSizes,
        genderRaw
      );
      setAudienceGender(detected);
      if (detected === "woman") {
        setHeightCm(163);
        setWeightInput("58");
        setFootLengthCm(23.5);
      } else if (detected === "kid") {
        setHeightCm(135);
        setChildAgeYears(8);
        setFootLengthCm(20.5);
      } else {
        setHeightCm(175);
        setWeightInput("75");
        setFootLengthCm(26.5);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleAudienceChange = (newAudience: AudienceGender) => {
    setAudienceGender(newAudience);
    if (newAudience === "woman") {
      setHeightCm(163);
      setFootLengthCm(23.5);
      if (!weightInput || Number(weightInput) > 120 || Number(weightInput) < 35) {
        setWeightInput("58");
      }
    } else if (newAudience === "kid") {
      setHeightCm(135);
      setChildAgeYears(8);
      setFootLengthCm(20.5);
    } else {
      setHeightCm(175);
      setFootLengthCm(26.5);
      if (!weightInput || Number(weightInput) < 40) {
        setWeightInput("75");
      }
    }
  };

  if (!mounted || !isOpen) return null;

  const modalContent = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200">
        <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="size-recommender-title"
          tabIndex={-1}
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ type: "spring", damping: 30, stiffness: 350 }}
          className="relative w-full max-w-2xl lg:max-w-3xl overflow-hidden rounded-[2rem] bg-[#0c0d12]/98 backdrop-blur-2xl border border-white/15 text-white shadow-[0_25px_80px_rgba(0,0,0,0.9)] flex flex-col max-h-[92vh] z-10 outline-none"
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none z-30" />

          {/* HEADER */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-white/[0.03]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-sm">
                {isShoe ? <Footprints className="w-4 h-4" /> : <Ruler className="w-4 h-4" />}
              </div>
              <div>
                <h3 id="size-recommender-title" className="text-base font-black text-white tracking-tight">
                  {isShoe ? "Guía y Calculador de Talla (US · EU · CM)" : "Calculá tu talla ideal"}
                </h3>
                <p className="text-xs text-white/50 font-medium">
                  {brandName || (isShoe ? "Calzado" : "Camisetas")}
                  {!isShoe && versionName && !/^est[aá]ndar$/i.test(versionName)
                    ? ` · Versión ${versionName}`
                    : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.15] border border-white/10 text-white/70 hover:text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-sm"
              aria-label="Cerrar asistente"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* TABS Y SELECTOR DE GÉNERO */}
          <div className="flex flex-col sm:flex-row border-b border-white/10 bg-black/40 px-5 py-2.5 justify-between items-stretch sm:items-center gap-2.5">
            <div className="flex gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/10">
              <button
                type="button"
                aria-pressed={activeTab === "calculator"}
                onClick={() => setActiveTab("calculator")}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                  activeTab === "calculator"
                    ? "bg-primary text-white shadow-sm"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>{isShoe ? "Por medida en CM" : "Calculador"}</span>
              </button>
              <button
                type="button"
                aria-pressed={activeTab === "table"}
                onClick={() => setActiveTab("table")}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                  activeTab === "table"
                    ? "bg-primary text-white shadow-sm"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                <span>{isShoe ? "Tabla US / EU / CM" : "Tabla de Medidas"}</span>
              </button>
            </div>

            <div className="flex rounded-xl bg-black/60 p-1 border border-white/10 text-xs font-bold">
              {(
                [
                  { id: "man" as const, label: "Hombre", Icon: User },
                  { id: "woman" as const, label: "Mujer", Icon: User },
                  { id: "kid" as const, label: "Niños", Icon: Baby },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={audienceGender === id}
                  onClick={() => handleAudienceChange(id)}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1 px-3 py-1 rounded-lg transition-all cursor-pointer active:scale-95 ${
                    audienceGender === id
                      ? "bg-white text-black font-black shadow-sm"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>
          </div>

          {/* CONTENIDO DELEGADO SEGÚN VERTICAL */}
          <div className="p-4 sm:p-5 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 space-y-4">
            {isShoe ? (
              <ShoeSizeRecommenderContent
                activeTab={activeTab}
                audienceGender={audienceGender}
                footLengthCm={footLengthCm}
                setFootLengthCm={setFootLengthCm}
                fitPreference={fitPreference}
                setFitPreference={setFitPreference}
                brandName={brandName}
                availableSizes={availableSizes}
                onSelectSize={onSelectSize}
                onClose={onClose}
              />
            ) : (
              <JerseySizeRecommenderContent
                activeTab={activeTab}
                audienceGender={audienceGender}
                heightCm={heightCm}
                setHeightCm={setHeightCm}
                weightUnit={weightUnit}
                setWeightUnit={setWeightUnit}
                weightInput={weightInput}
                setWeightInput={setWeightInput}
                fitPreference={fitPreference}
                setFitPreference={setFitPreference}
                childAgeYears={childAgeYears}
                setChildAgeYears={setChildAgeYears}
                brandName={brandName}
                versionName={versionName}
                availableSizes={availableSizes}
                onSelectSize={onSelectSize}
                onClose={onClose}
              />
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
}
