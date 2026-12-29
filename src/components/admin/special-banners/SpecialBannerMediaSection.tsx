import React from "react";
import { Image as ImageIcon, Film } from "lucide-react";
import MediaUpload from "@/components/admin/MediaUpload";
import { SpecialBanner } from "./types";

interface SpecialBannerMediaSectionProps {
    formData: Partial<SpecialBanner>;
    onUpdateField: (field: keyof SpecialBanner, value: string) => void;
}

export default function SpecialBannerMediaSection({
    formData,
    onUpdateField,
}: SpecialBannerMediaSectionProps) {
    return (
        <div className="space-y-8">
            {/* Medios de Fondo */}
            <div>
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4">Medios de Fondo</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 items-start">
                    {/* Background Image */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-end">
                            <label className="text-sm font-bold text-gray-200 flex items-center gap-2">
                                <ImageIcon size={16} className="text-primary" /> Imagen de Fondo
                            </label>
                            <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-0.5 rounded">Fondo del hero</span>
                        </div>
                        <div className="aspect-video w-full">
                            <MediaUpload
                                type="image"
                                value={formData.background_image_url || ""}
                                onChange={(url) => onUpdateField("background_image_url", url)}
                                onRemove={() => onUpdateField("background_image_url", "")}
                                className="bg-neutral-900/50 hover:bg-neutral-900 border-dashed border-white/20 hover:border-white/40 shadow-inner"
                            />
                        </div>
                    </div>

                    {/* Background Video */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-end">
                            <label className="text-sm font-bold text-gray-200 flex items-center gap-2">
                                <Film size={16} className="text-purple-400" /> Video Loop (Opcional)
                            </label>
                            <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-0.5 rounded">Se mueve en PC</span>
                        </div>
                        <div className="aspect-video w-full">
                            <MediaUpload
                                type="video"
                                value={formData.background_video_url || ""}
                                onChange={(url) => onUpdateField("background_video_url", url)}
                                onRemove={() => onUpdateField("background_video_url", "")}
                                className="bg-neutral-900/50 hover:bg-neutral-900 border-dashed border-white/20 hover:border-white/40 shadow-inner"
                            />
                        </div>
                    </div>
                </div>
                <p className="mt-4 text-xs text-neutral-400">El encuadre y el acercamiento se acomodan abajo, en la vista previa.</p>
            </div>

            {/* Logo */}
            <div>
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4">Logo</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 items-start">
                    <div className="space-y-3">
                        <label className="text-sm font-bold text-gray-200 flex items-center gap-2">
                            <ImageIcon size={16} className="text-yellow-400" /> Logo del Evento
                        </label>
                        <p className="text-[10px] text-gray-500">Aparece junto al título. Ej: escudo del clásico, logo del torneo.</p>
                        <div className="aspect-square w-full max-w-[200px]">
                            <MediaUpload
                                type="image"
                                value={formData.logo_url || ""}
                                onChange={(url) => onUpdateField("logo_url", url)}
                                onRemove={() => onUpdateField("logo_url", "")}
                                className="bg-neutral-900/50 hover:bg-neutral-900 border-dashed border-white/20 hover:border-white/40 shadow-inner"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
