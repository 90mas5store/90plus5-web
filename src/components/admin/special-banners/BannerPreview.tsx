import React, { useState } from "react";
import CollectionHero from "@/components/collection/CollectionHero";
import DeviceFrame from "@/components/admin/preview/DeviceFrame";
import DraggablePhoto from "@/components/admin/preview/DraggablePhoto";
import PhotoControls from "@/components/admin/preview/PhotoControls";
import Segmented from "@/components/admin/ui/Segmented";
import { HINT, LABEL, TEXT_BUTTON } from "@/components/admin/ui/styles";
import type { CollectionProduct } from "@/lib/admin/collectionProducts";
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

const DEVICE_OPTIONS = (Object.keys(PREVIEW_DEVICES) as PreviewDevice[]).map((value) => ({ value, label: PREVIEW_DEVICES[value].label }));

interface BannerPreviewProps {
    formData: Partial<SpecialBanner>;
    /** Todas las colecciones: las activas salen como pestañas, igual que en la portada. */
    banners: SpecialBanner[];
    products: CollectionProduct[];
    set: (patch: Partial<SpecialBanner>) => void;
}

/** La portada y la página de la colección tal como salen en cada pantalla. El encuadre se acomoda arrastrando la foto. */
export default function BannerPreview({ formData, banners, products, set }: BannerPreviewProps) {
    const [previewMode, setPreviewMode] = useState<PreviewDevice>("mobile");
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
    const setPoint = (next: FocalPoint) => set({ [field]: formatFocalPoint(next) });
    const reset = () => set({ [field]: DEFAULT_FOCAL_POINT, [zoomField]: ZOOM.min });

    return (
        <div className="space-y-5 border-t border-white/[0.06] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className={LABEL}>Así se ve en la tienda</h3>
                <Segmented label="Pantalla" options={DEVICE_OPTIONS} value={previewMode} onChange={(value) => setPreviewMode(value)} className="w-full sm:w-64" />
            </div>
            {/* Cada aparato en su propia pantalla: cambiar de uno a otro la arma de nuevo */}
            <div key={previewMode} className={`grid gap-5 ${previewMode === "mobile" ? "sm:grid-cols-2" : ""}`}>
                <figure className="min-w-0">
                    <figcaption className="mb-2 text-xs font-semibold text-neutral-400">Portada</figcaption>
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
                    <figcaption className="mb-2 text-xs font-semibold text-neutral-400">Página de la colección</figcaption>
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
                onZoom={(next) => set({ [zoomField]: next })}
                canMove={{ x: homeSlack.x > 0 || collectionSlack.x > 0, y: homeSlack.y > 0 || collectionSlack.y > 0 }}
            />

            <div className="flex flex-wrap items-start justify-between gap-3">
                <p className={`max-w-prose ${HINT}`}>
                    Arrastrá la foto para acomodarla y bajá en la portada para ver las camisas. El mismo encuadre vale para las dos páginas; el celular y la PC llevan cada uno el suyo.{" "}
                    {products.length === 0
                        ? "Sin camisas elegidas, se cuelgan solas las del enlace de destino, alternando equipos."
                        : "El fondo de las camisas se quita solo si la foto lo tiene blanco. Con maniquí, percha u otro fondo, esa camisa no sale."}
                </p>
                <button type="button" onClick={reset} className={TEXT_BUTTON}>
                    Empezar de nuevo
                </button>
            </div>
        </div>
    );
}
