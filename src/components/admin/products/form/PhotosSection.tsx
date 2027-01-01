'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Image as ImageIcon, Loader2, Plus, Star, Trash2, Wand2, type LucideIcon } from 'lucide-react';
import ImageUpload from '@/components/admin/ImageUpload';
import ImageTouchUpModal from '@/components/admin/image-editor/ImageTouchUpModal';
import { PHOTO_ACCEPT } from '@/lib/images/photoUploadRules';
import { ADMIN_PREVIEW_WIDTH, getOptimizedImageUrl } from '@/lib/images/variants';
import type { ProductForm } from '../useProductForm';
import FormSection from '@/components/admin/ui/FormSection';
import Sheet from '@/components/admin/ui/Sheet';
import { useGalleryPhotos } from './useGalleryPhotos';
import { HINT, LABEL } from '@/components/admin/ui/styles';

const TILE = 'relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-white/[0.04]';

export default function PhotosSection({ form }: { form: ProductForm }) {
    const { formData, productImages } = form.draft;
    const gallery = useGalleryPhotos(productImages, form.setImages);
    const [openId, setOpenId] = useState<string | null>(null);

    const index = productImages.findIndex((image) => image.tempId === openId);
    const open = productImages[index];

    /** La principal actual pasa al lugar que deja la nueva. */
    const makeMain = () => {
        const previous = formData.image_url;
        form.setFields({ image_url: open.image_url });
        form.setImages((prev) =>
            prev.flatMap((image) => {
                if (image.tempId !== open.tempId) return [image];
                return previous ? [{ tempId: previous, image_url: previous, sort_order: image.sort_order }] : [];
            })
        );
    };

    const action = (Icon: LucideIcon, label: string, run: () => void, options: { disabled?: boolean; keepOpen?: boolean; danger?: boolean } = {}) => (
        <li key={label}>
            <button
                type="button"
                disabled={options.disabled}
                onClick={() => {
                    run();
                    if (!options.keepOpen) setOpenId(null);
                }}
                className={`flex min-h-12 w-full items-center gap-3 text-left text-sm font-semibold transition-colors disabled:opacity-30 ${
                    options.danger ? 'text-red-400 hover:text-red-300' : 'text-neutral-200 hover:text-white'
                }`}
            >
                <Icon aria-hidden className="h-4 w-4 shrink-0" />
                {label}
            </button>
        </li>
    );

    return (
        <FormSection title="Fotos">
            <ImageUpload value={formData.image_url} onChange={(image_url) => form.setFields({ image_url })} uniformSize />

            <div className="mt-5 border-t border-white/[0.06] pt-4">
                <h3 className={LABEL}>Más fotos · {productImages.length}</h3>
                <ul className="mt-3 grid grid-cols-4 gap-2">
                    {productImages.map((image, i) => (
                        <li key={image.tempId}>
                            <button
                                type="button"
                                onClick={() => setOpenId(image.tempId)}
                                aria-label={`Opciones de la foto ${i + 1}`}
                                className={`${TILE} w-full active:scale-[0.97] transition-transform`}
                            >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={getOptimizedImageUrl(image.image_url, ADMIN_PREVIEW_WIDTH)} alt="" loading="lazy" className="h-full w-full object-contain" />
                            </button>
                        </li>
                    ))}
                    <li>
                        <label
                            className={`${TILE} cursor-pointer text-neutral-300 hover:bg-white/[0.08] focus-within:ring-2 focus-within:ring-white/40 transition-colors ${gallery.progress ? 'pointer-events-none' : ''}`}
                        >
                            {gallery.progress ? <Loader2 aria-hidden className="h-5 w-5 animate-spin" /> : <Plus aria-hidden className="h-5 w-5" />}
                            <input
                                type="file"
                                accept={PHOTO_ACCEPT}
                                multiple
                                disabled={Boolean(gallery.progress)}
                                aria-label="Agregar fotos"
                                className="sr-only"
                                onChange={(event) => {
                                    void gallery.upload(Array.from(event.target.files ?? []));
                                    event.target.value = '';
                                }}
                            />
                        </label>
                    </li>
                </ul>
                <p role="status" className={`${HINT} mt-2`}>
                    {gallery.progress || (productImages.length > 0 ? 'Tocá una foto para retocarla, moverla o quitarla.' : 'Agregá la espalda, los detalles o la tela.')}
                </p>
            </div>

            {open && (
                <Sheet title={`Foto ${index + 1} de ${productImages.length}`} onClose={() => setOpenId(null)}>
                    <div className="min-h-0 overflow-y-auto overscroll-contain px-5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={getOptimizedImageUrl(open.image_url, ADMIN_PREVIEW_WIDTH)} alt="" className="mx-auto h-40 object-contain" />
                        <ul className="mt-2 divide-y divide-white/[0.06]">
                            {action(Wand2, 'Quitar fondo o retocar', () => void gallery.retouch(open))}
                            {action(formData.image_url ? Star : ImageIcon, 'Poner como principal', makeMain)}
                            {action(ArrowLeft, 'Mover antes', () => gallery.move(open.tempId, -1), { disabled: index === 0, keepOpen: true })}
                            {action(ArrowRight, 'Mover después', () => gallery.move(open.tempId, 1), {
                                disabled: index === productImages.length - 1,
                                keepOpen: true,
                            })}
                            {action(Trash2, 'Quitar foto', () => gallery.removeImage(open.tempId), { danger: true })}
                        </ul>
                    </div>
                </Sheet>
            )}

            {gallery.retouching && (
                <ImageTouchUpModal
                    originalSrc={gallery.retouching.original_url || gallery.retouching.image_url}
                    currentCutoutSrc={gallery.retouching.image_url}
                    originalPlacement={gallery.retouching.original_placement}
                    allowUniformSize
                    onSave={gallery.saveRetouch}
                    onClose={gallery.closeRetouch}
                />
            )}
        </FormSection>
    );
}
