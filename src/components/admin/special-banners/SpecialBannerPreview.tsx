import React from "react";
import { ChevronDown, Eye } from "lucide-react";
import CollectionStage from "@/components/hero/CollectionStage";
import type { SelectedCollectionProduct } from "@/components/admin/SpecialBannerProductSelector";
import { toLockerScene } from "@/lib/hero/lockerRoom";
import { cutoutUrl } from "@/lib/images/cutout";
import type { SpecialBanner } from "./types";

interface SpecialBannerPreviewProps {
    formData: Partial<SpecialBanner>;
    products: SelectedCollectionProduct[];
    previewOpen: boolean;
    onTogglePreview: () => void;
    previewMode: "desktop" | "mobile";
    onChangePreviewMode: (mode: "desktop" | "mobile") => void;
}

/** Como si el cliente ya hubiera bajado: camisas descubiertas y quietas. */
const REVEALED = { "--shift": 0, "--reveal": 1, "--swing": 0 } as React.CSSProperties;

/** El mismo hero de la portada, con lo que se está editando. */
export default function SpecialBannerPreview({ formData, products, previewOpen, onTogglePreview, previewMode, onChangePreviewMode }: SpecialBannerPreviewProps) {
    const scene = toLockerScene(
        { ...formData, title: formData.title || "Título de la colección" },
        products.map((product) => ({
            id: product.id,
            team: product.team_name || "",
            model: product.name,
            image: cutoutUrl(product.image_url) ?? product.image_url,
            href: "#",
        }))
    );

    return (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white/[0.03]">
                <button type="button" onClick={onTogglePreview} aria-expanded={previewOpen} className="flex min-h-9 items-center gap-2 text-sm font-bold text-white">
                    <Eye size={16} aria-hidden="true" /> Así se ve en la portada
                    <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${previewOpen ? "rotate-180" : ""}`} />
                </button>
                {previewOpen && (
                    <div className="flex gap-1 text-xs font-bold">
                        {(["mobile", "desktop"] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                aria-pressed={previewMode === mode}
                                onClick={() => onChangePreviewMode(mode)}
                                className={`rounded-lg px-3 py-1.5 ${previewMode === mode ? "bg-white text-black" : "text-neutral-300 hover:text-white"}`}
                            >
                                {mode === "mobile" ? "Celular" : "PC"}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            {previewOpen && (
                <div className="bg-black/30 p-4">
                    {/* React 18 no conoce `inert`: con "" pasa al HTML; los enlaces de la muestra no se tocan */}
                    <div {...({ inert: "" } as object)} style={REVEALED} className={`mx-auto overflow-hidden ${previewMode === "mobile" ? "max-w-[375px]" : "min-w-0"}`}>
                        <CollectionStage scenes={[scene]} index={0} heightClass="min-h-[300px]" />
                    </div>
                    <p className="mt-3 text-xs text-neutral-400">
                        {products.length === 0
                            ? "Sin camisas elegidas, se cuelgan solas las del enlace de destino, alternando equipos."
                            : "El fondo se quita solo si la foto lo tiene blanco. Con maniquí, percha u otro fondo, esa camisa no sale en el hero."}
                    </p>
                </div>
            )}
        </div>
    );
}
