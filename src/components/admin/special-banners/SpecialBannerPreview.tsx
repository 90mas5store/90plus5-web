import React, { useState } from "react";
import { ChevronDown, Eye } from "lucide-react";
import CollectionHero from "@/components/collection/CollectionHero";
import DeviceFrame from "@/components/admin/preview/DeviceFrame";
import DraggablePhoto from "@/components/admin/preview/DraggablePhoto";
import PhotoControls from "@/components/admin/preview/PhotoControls";
import type { SelectedCollectionProduct } from "@/components/admin/SpecialBannerProductSelector";
import { PREVIEW_DEVICES, type PreviewDevice } from "@/lib/config/previewDevices";
import { toLockerScene } from "@/lib/hero/lockerRoom";
import { PLACEHOLDER_SHIRTS } from "@/lib/hero/placeholderShirts";
import { cutoutUrl } from "@/lib/images/cutout";
import { DEFAULT_FOCAL_POINT, formatFocalPoint, parseFocalPoint, ZOOM, zoomRatio, type FocalPoint } from "@/lib/images/focalPoint";
import HomePreview from "./HomePreview";
import type { SpecialBanner } from "./types";

/** El encabezado de la colección es bajo: basta con mostrar esa parte de la pantalla. */
const COLLECTION_HEIGHT = { mobile: 272, desktop: 384 };
const NO_SLACK: FocalPoint = { x: 0, y: 0 };
const POSITION_FIELD = { mobile: "image_position_mobile", desktop: "image_position_desktop" } as const;
const ZOOM_FIELD = { mobile: "image_zoom_mobile", desktop: "image_zoom_desktop" } as const;

interface SpecialBannerPreviewProps {
    formData: Partial<SpecialBanner>;
    /** Todas las colecciones: las activas salen como pestañas, igual que en la portada. */
    banners: SpecialBanner[];
    products: SelectedCollectionProduct[];
    previewOpen: boolean;
    onTogglePreview: () => void;
    previewMode: PreviewDevice;
    onChangePreviewMode: (mode: PreviewDevice) => void;
    onUpdateField: (field: keyof SpecialBanner, value: string | number) => void;
}

/** La portada y la página de la colección tal como salen en cada pantalla. El encuadre se acomoda arrastrando la foto. */
export default function SpecialBannerPreview({
    formData, banners, products, previewOpen, onTogglePreview, previewMode, onChangePreviewMode, onUpdateField,
}: SpecialBannerPreviewProps) {
    const [homeSlack, setHomeSlack] = useState(NO_SLACK);
    const [collectionSlack, setCollectionSlack] = useState(NO_SLACK);

    const banner = { ...formData, title: formData.title || "Título de la colección" };
    const scene = toLockerScene(
        banner,
        products.length === 0
            ? PLACEHOLDER_SHIRTS
            : products.map((product) => ({
                  id: product.id,
                  team: product.team_name || "",
                  model: product.name,
                  logo: product.team_logo,
                  image: cutoutUrl(product.image_url) ?? product.image_url,
                  href: "#",
              }))
    );
    const visible = banners.filter(({ id, active }) => active || id === formData.id);
    const scenes = visible.some(({ id }) => id === formData.id)
        ? visible.map((item) => (item.id === formData.id ? scene : toLockerScene(item, [])))
        : [...visible.map((item) => toLockerScene(item, [])), scene];

    const device = PREVIEW_DEVICES[previewMode];
    const field = POSITION_FIELD[previewMode];
    const point = parseFocalPoint(formData[field]);
    const zoomField = ZOOM_FIELD[previewMode];
    const zoom = formData[zoomField] ?? ZOOM.min;
    const setPoint = (next: FocalPoint) => onUpdateField(field, formatFocalPoint(next));
    const reset = () => {
        onUpdateField(field, DEFAULT_FOCAL_POINT);
        onUpdateField(zoomField, ZOOM.min);
    };

    return (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white/[0.03]">
                <button type="button" onClick={onTogglePreview} aria-expanded={previewOpen} className="flex min-h-9 items-center gap-2 text-sm font-bold text-white">
                    <Eye size={16} aria-hidden="true" /> Así se ve en la tienda
                    <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${previewOpen ? "rotate-180" : ""}`} />
                </button>
                {previewOpen && (
                    <div className="flex gap-1 text-xs font-bold">
                        {(Object.keys(PREVIEW_DEVICES) as PreviewDevice[]).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                aria-pressed={previewMode === mode}
                                onClick={() => onChangePreviewMode(mode)}
                                className={`min-h-9 rounded-lg px-3 ${previewMode === mode ? "bg-white text-black" : "text-neutral-300 hover:text-white"}`}
                            >
                                {PREVIEW_DEVICES[mode].label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            {previewOpen && (
                <div className="space-y-5 bg-black/30 p-4">
                    {/* Cada aparato en su propia pantalla: cambiar de uno a otro la arma de nuevo */}
                    <div key={previewMode} className={`grid gap-5 ${previewMode === "mobile" ? "sm:grid-cols-2" : ""}`}>
                        <figure className="min-w-0">
                            <figcaption className="mb-2 text-xs font-semibold text-neutral-300">Portada</figcaption>
                            <DeviceFrame title={`Portada en ${device.label}`} width={device.width} height={device.height}>
                                <HomePreview
                                    scenes={scenes}
                                    index={scenes.indexOf(scene)}
                                    showVideo={previewMode === "desktop"}
                                    value={point}
                                    onChange={setPoint}
                                    zoom={zoomRatio(zoom)}
                                    onSlack={setHomeSlack}
                                />
                            </DeviceFrame>
                        </figure>
                        <figure className="min-w-0">
                            <figcaption className="mb-2 text-xs font-semibold text-neutral-300">Página de la colección</figcaption>
                            <DeviceFrame title={`Página de la colección en ${device.label}`} width={device.width} height={COLLECTION_HEIGHT[previewMode]}>
                                <DraggablePhoto value={point} onChange={setPoint} zoom={zoomRatio(zoom)} onSlack={setCollectionSlack}>
                                    <CollectionHero banner={banner as SpecialBanner} totalProducts={products.length} />
                                </DraggablePhoto>
                            </DeviceFrame>
                        </figure>
                    </div>

                    <PhotoControls
                        point={point}
                        onPoint={setPoint}
                        zoom={zoom}
                        onZoom={(next) => onUpdateField(zoomField, next)}
                        canMove={{ x: homeSlack.x > 0 || collectionSlack.x > 0, y: homeSlack.y > 0 || collectionSlack.y > 0 }}
                    />

                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <p className="max-w-prose text-xs text-neutral-400">
                            Arrastrá la foto para acomodarla y bajá en la portada para ver las camisas. El mismo encuadre vale para las dos páginas; el celular y la PC llevan cada uno el suyo.{" "}
                            {products.length === 0
                                ? "Sin camisas elegidas, se cuelgan solas las del enlace de destino, alternando equipos."
                                : "El fondo de las camisas se quita solo si la foto lo tiene blanco. Con maniquí, percha u otro fondo, esa camisa no sale."}
                        </p>
                        <button type="button" onClick={reset} className="min-h-9 text-xs font-semibold text-neutral-300 hover:text-white">
                            Empezar de nuevo
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
