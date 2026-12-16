import React from "react";
import { Eye, Monitor, Smartphone, ChevronDown } from "lucide-react";
import { SpecialBanner } from "./types";

interface SpecialBannerPreviewProps {
    formData: Partial<SpecialBanner>;
    previewOpen: boolean;
    onTogglePreview: () => void;
    previewMode: "desktop" | "mobile";
    onChangePreviewMode: (mode: "desktop" | "mobile") => void;
}

export default function SpecialBannerPreview({
    formData,
    previewOpen,
    onTogglePreview,
    previewMode,
    onChangePreviewMode,
}: SpecialBannerPreviewProps) {
    return (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
            <button
                type="button"
                onClick={onTogglePreview}
                className="w-full flex items-center justify-between px-5 py-3 bg-white/[0.03] hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
                <span className="flex items-center gap-2 text-xs font-bold text-gray-300 uppercase tracking-widest">
                    <Eye size={14} className="text-primary" /> Vista Previa en el Home
                </span>
                <div className="flex items-center gap-3">
                    {previewOpen && (
                        <div
                            className="flex bg-black/40 rounded-lg p-0.5 border border-white/10"
                            onClick={e => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                onClick={() => onChangePreviewMode("desktop")}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                                    previewMode === "desktop" ? "bg-white text-black" : "text-gray-500 hover:text-white"
                                }`}
                            >
                                <Monitor size={11} /> Desktop
                            </button>
                            <button
                                type="button"
                                onClick={() => onChangePreviewMode("mobile")}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                                    previewMode === "mobile" ? "bg-white text-black" : "text-gray-500 hover:text-white"
                                }`}
                            >
                                <Smartphone size={11} /> Mobile
                            </button>
                        </div>
                    )}
                    <ChevronDown size={14} className={`text-gray-500 transition-transform ${previewOpen ? "rotate-180" : ""}`} />
                </div>
            </button>

            {previewOpen && (
                <div className="p-4 bg-black/20">
                    <div className={`mx-auto transition-all duration-300 ${previewMode === "mobile" ? "max-w-[390px]" : "w-full"}`}>
                        {/* Réplica del hero del Home: imagen a sangre + cápsula de vidrio con título,
                            etiqueta de campaña en línea con el subtítulo y CTA blanco con "→". */}
                        <div
                            className={`relative rounded-3xl overflow-hidden bg-[#07080a] border border-white/10 flex ${
                                previewMode === "mobile" ? "min-h-[420px] items-end" : "min-h-[300px] items-center"
                            }`}
                        >
                            <div className="absolute inset-0">
                                {formData.background_image_url ? (
                                    <img
                                        src={formData.background_image_url}
                                        alt=""
                                        style={{
                                            objectPosition: previewMode === "mobile"
                                                ? (formData.image_position_mobile || "50% 50%")
                                                : (formData.image_position_desktop || "50% 50%")
                                        }}
                                        className="w-full h-full object-cover opacity-90 brightness-[0.94] transition-all duration-300"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-[#121319] via-[#090a0e] to-black" />
                                )}
                                {previewMode === "mobile" ? (
                                    <div className="absolute bottom-0 inset-x-0 h-[56%] bg-gradient-to-t from-[#07080a] via-[#07080a]/75 to-transparent" />
                                ) : (
                                    <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#07080a]/80 via-[#07080a]/40 to-transparent" />
                                )}
                            </div>

                            <div className={`relative z-10 w-full flex items-center justify-between gap-6 ${previewMode === "mobile" ? "p-3 pb-6" : "p-6"}`}>
                                <div
                                    className={`flex flex-col items-start rounded-3xl bg-black/45 border border-white/15 border-t-white/30 backdrop-blur-xl backdrop-saturate-150 shadow-[0_20px_50px_rgba(0,0,0,0.6)] ${
                                        previewMode === "mobile" ? "w-full p-3.5" : "max-w-[60%] p-6"
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        {formData.logo_url && (
                                            <img
                                                src={formData.logo_url}
                                                alt=""
                                                className={`object-contain shrink-0 ${previewMode === "mobile" ? "h-8 w-8" : "h-12 w-12"}`}
                                            />
                                        )}
                                        <h3 className={`font-black uppercase text-white tracking-tight leading-[1.08] ${previewMode === "mobile" ? "text-xl" : "text-4xl"}`}>
                                            {formData.title || "TÍTULO DEL EVENTO"}
                                        </h3>
                                    </div>

                                    {(formData.badge_primary_text || formData.subtitle) && (
                                        <p className={`text-white/85 mt-1.5 leading-snug ${previewMode === "mobile" ? "text-[11.5px] line-clamp-2" : "text-sm"}`}>
                                            {formData.badge_primary_text && (
                                                <span className="font-bold text-white">{formData.badge_primary_text} · </span>
                                            )}
                                            {formData.subtitle}
                                        </p>
                                    )}

                                    {formData.button_text && (
                                        <span
                                            className={`mt-3 inline-flex items-center justify-center rounded-[0.875rem] bg-white text-black font-extrabold ${
                                                previewMode === "mobile" ? "w-full px-3.5 py-2.5 text-xs" : "px-6 py-3 text-sm"
                                            }`}
                                        >
                                            {formData.button_text} →
                                        </span>
                                    )}
                                </div>

                                {formData.decoration_image_url && previewMode === "desktop" && (
                                    <img
                                        src={formData.decoration_image_url}
                                        alt=""
                                        className="w-44 h-44 object-contain shrink-0 pointer-events-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
                                    />
                                )}
                            </div>

                            <div className="absolute top-2 right-2 z-20">
                                <span className="text-[8px] font-mono bg-black/60 text-gray-400 px-1.5 py-0.5 rounded border border-white/10">
                                    {formData.link_url || (formData.slug ? `/coleccion/${formData.slug}` : "/catalogo")}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
