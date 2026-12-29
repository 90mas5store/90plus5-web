import { CARD } from '@/components/admin/surfaces';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import BannerPreview from './BannerPreview';
import MediaField from './MediaField';
import type { SpecialBanner } from './types';
import type { BannerEditorState } from './useBannerEditor';

interface BannerPhotosProps {
    editor: BannerEditorState;
    banners: SpecialBanner[];
    set: (patch: Partial<SpecialBanner>) => void;
}

/** Foto, video y logo, con la vista previa donde se acomoda el encuadre. */
export default function BannerPhotos({ editor, banners, set }: BannerPhotosProps) {
    const { banner, products } = editor;
    return (
        <section className={CARD}>
            <SectionHeader title="Foto y encuadre" />
            <div className="mb-6 grid gap-5 lg:grid-cols-3">
                <MediaField label="Foto de fondo" type="image" value={banner.background_image_url} onChange={(background_image_url) => set({ background_image_url })} />
                <MediaField label="Video (opcional)" hint="Solo se mueve en la computadora." type="video" value={banner.background_video_url} onChange={(background_video_url) => set({ background_video_url })} />
                <MediaField label="Logo (opcional)" hint="Sale junto al título." type="image" value={banner.logo_url} onChange={(logo_url) => set({ logo_url })} contain />
            </div>
            <BannerPreview formData={banner} banners={banners} products={products ?? []} set={set} />
        </section>
    );
}
