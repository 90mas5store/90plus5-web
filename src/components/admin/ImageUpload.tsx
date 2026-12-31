'use client';

import { useRef, useState } from 'react';
import { Loader2, Paintbrush, Upload, Wand2 } from 'lucide-react';
import { ADD_BUTTON, HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { PHOTO_ACCEPT } from '@/lib/images/photoUploadRules';
import { ADMIN_PREVIEW_WIDTH, getOptimizedImageUrl } from '@/lib/images/variants';
import ImageTouchUpModal from './image-editor/ImageTouchUpModal';
import { CHECKERBOARD } from './image-editor/checkerboard';
import { usePhotoUpload } from './usePhotoUpload';

interface ImageUploadProps {
    value?: string;
    onChange: (url: string) => void;
    /** Fotos de producto: al recortar, todas quedan en el mismo lienzo. */
    uniformSize?: boolean;
}

/** Una foto con sus acciones al lado: subirla, quitarle el fondo y retocarla. */
export default function ImageUpload({ value = '', onChange, uniformSize = false }: ImageUploadProps) {
    const photo = usePhotoUpload(value, onChange, uniformSize);
    const fileInput = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [editor, setEditor] = useState<{ removeBackground: boolean } | null>(null);
    const busy = photo.busy !== null;

    const openEditor = async (removeBackground: boolean) => {
        await photo.findOriginal();
        setEditor({ removeBackground });
    };

    return (
        <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-start gap-4">
            <input
                ref={fileInput}
                type="file"
                accept={PHOTO_ACCEPT}
                aria-label="Elegir foto"
                tabIndex={-1}
                className="hidden"
                onChange={(event) => {
                    void photo.upload(event.target.files?.[0]);
                    event.target.value = '';
                }}
            />
            <button
                type="button"
                aria-label={value ? 'Cambiar foto' : 'Subir foto'}
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    void photo.upload(event.dataTransfer.files?.[0]);
                }}
                className={`relative flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl text-neutral-400 transition-colors ${
                    dragging ? 'bg-white/10 ring-2 ring-white/40' : 'bg-white/[0.04] hover:text-white'
                }`}
                style={value && !dragging ? CHECKERBOARD : undefined}
            >
                {value ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={getOptimizedImageUrl(value, ADMIN_PREVIEW_WIDTH)} alt="" className="h-full w-full object-contain p-2" />
                ) : (
                    <Upload aria-hidden className="h-6 w-6" />
                )}
                {busy && (
                    <span role="status" aria-label={photo.busy === 'uploading' ? 'Subiendo foto' : 'Abriendo foto'} className="absolute inset-0 flex items-center justify-center bg-[#07080a]/80">
                        <Loader2 aria-hidden className="h-6 w-6 animate-spin text-white" />
                    </span>
                )}
            </button>

            {value ? (
                <div className="grid min-w-0 gap-2">
                    <button type="button" disabled={busy} onClick={() => void openEditor(true)} className={ADD_BUTTON}>
                        <Wand2 aria-hidden className="h-4 w-4" />
                        Quitar fondo
                    </button>
                    <button type="button" disabled={busy} onClick={() => void openEditor(false)} className={ADD_BUTTON}>
                        <Paintbrush aria-hidden className="h-4 w-4" />
                        Retocar
                    </button>
                    <div className="flex flex-wrap gap-x-4">
                        <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className={TEXT_BUTTON}>
                            Cambiar
                        </button>
                        <button type="button" disabled={busy} onClick={photo.remove} className={TEXT_BUTTON}>
                            Quitar
                        </button>
                        {photo.restore && (
                            <button type="button" disabled={busy} onClick={photo.restore} className={TEXT_BUTTON}>
                                Volver a la original
                            </button>
                        )}
                    </div>
                </div>
            ) : (
                <div className="min-w-0 self-center">
                    <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className={ADD_BUTTON}>
                        <Upload aria-hidden className="h-4 w-4" />
                        {photo.busy === 'uploading' ? 'Subiendo…' : 'Subir foto'}
                    </button>
                    <p className={`${HINT} mt-2`}>JPG, PNG, WEBP o AVIF, hasta 15 MB.</p>
                </div>
            )}

            {editor && value && (
                <ImageTouchUpModal
                    originalSrc={photo.original?.url || value}
                    currentCutoutSrc={value}
                    originalPlacement={photo.original?.placement}
                    autoRunRemoval={editor.removeBackground}
                    allowUniformSize={uniformSize}
                    onSave={photo.saveCutout}
                    onClose={() => setEditor(null)}
                />
            )}
        </div>
    );
}
