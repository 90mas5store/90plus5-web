'use client';

import { useState } from 'react';
import { ArrowLeft, Copy, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD } from '@/components/admin/surfaces';
import SaveBar from '@/components/admin/ui/SaveBar';
import Switch from '@/components/admin/ui/Switch';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { requestLeave } from '@/lib/navigation/leaveGuard';
import BannerAddress from './BannerAddress';
import BannerPhotos from './BannerPhotos';
import BannerProducts from './BannerProducts';
import BannerTexts from './BannerTexts';
import type { SpecialBanner } from './types';
import { useBannerEditor } from './useBannerEditor';

interface BannerEditorProps {
    draft: Partial<SpecialBanner>;
    productsOf?: string;
    banners: SpecialBanner[];
    onSaved: () => void;
    onClose: () => void;
    onDuplicate: (banner: SpecialBanner) => void;
    onDelete: (banner: SpecialBanner) => void;
}

/** Una colección de la portada: textos, camisas, foto y dirección. */
export default function BannerEditor({ draft, productsOf, banners, onSaved, onClose, onDuplicate, onDelete }: BannerEditorProps) {
    const editor = useBannerEditor({ draft, productsOf, onSaved });
    const { banner, setBanner, isDirty } = editor;
    const guard = useUnsavedGuard(isDirty, ADMIN_ROUTES.storefront);
    const [isDeleting, setIsDeleting] = useState(false);
    const set = (patch: Partial<SpecialBanner>) => setBanner((prev) => ({ ...prev, ...patch }));
    const isSaved = Boolean(banner.id);

    return (
        <div className={`space-y-4 pb-20 sm:space-y-6 ${editor.saving ? 'pointer-events-none opacity-60' : ''}`}>
            <button type="button" onClick={() => requestLeave(onClose)} className={TEXT_BUTTON}>
                <ArrowLeft aria-hidden className="h-4 w-4" />
                Colecciones
            </button>

            <section className={`${CARD} !py-4`}>
                <div className="flex items-center justify-between gap-4">
                    <h2 className="min-w-0 break-words text-base font-black tracking-tight text-white sm:text-lg">{banner.title || 'Colección nueva'}</h2>
                    <Switch inline label={banner.active ? 'En la portada' : 'Apagada'} checked={banner.active ?? false} onChange={(active) => set({ active })} />
                </div>
            </section>

            <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-2">
                <BannerTexts editor={editor} set={set} />
                <BannerProducts editor={editor} />
            </div>
            <BannerPhotos editor={editor} banners={banners} set={set} />
            <BannerAddress editor={editor} set={set} />

            {isSaved && (
                <div className="flex flex-wrap gap-x-6">
                    <button type="button" onClick={() => requestLeave(() => onDuplicate(banner as SpecialBanner))} className={TEXT_BUTTON}>
                        <Copy aria-hidden className="h-4 w-4" />
                        Duplicar
                    </button>
                    <button type="button" onClick={() => setIsDeleting(true)} className={`${TEXT_BUTTON} hover:!text-rose-400`}>
                        <Trash2 aria-hidden className="h-4 w-4" />
                        Borrar colección
                    </button>
                </div>
            )}

            {isDirty && (
                <SaveBar
                    saving={editor.saving}
                    saveLabel={isSaved ? 'Guardar' : 'Crear colección'}
                    onSave={() => void editor.save()}
                    onDiscard={() => requestLeave(onClose)}
                />
            )}
            <ConfirmDialog
                open={guard.asking}
                title="Tenés cambios sin guardar"
                message="Si salís ahora se pierden."
                confirmLabel="Salir sin guardar"
                onConfirm={guard.discardAndLeave}
                onCancel={guard.stay}
            />
            <ConfirmDialog
                open={isDeleting}
                title="¿Borrar esta colección?"
                message="Se borra para siempre, junto con su página. Las camisas siguen en el catálogo."
                confirmLabel="Borrar"
                onConfirm={() => {
                    setIsDeleting(false);
                    onDelete(banner as SpecialBanner);
                }}
                onCancel={() => setIsDeleting(false)}
            />
        </div>
    );
}
