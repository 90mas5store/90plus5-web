'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import useToastMessage from '@/hooks/useToastMessage';
import { blobToFile } from '@/lib/image/browserImage';
import { findPhotoOriginal, savePhotoOriginal } from '@/lib/image/photoOriginal';
import type { Rect } from '@/lib/images/photoFrame';
import { photoFileProblem } from '@/lib/images/photoUploadRules';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import type { DraftImage } from '@/types/adminProduct';

const BUCKET = 'products';

/** Subir, retocar y ordenar las fotos de la galería. */
export function useGalleryPhotos(images: DraftImage[], setImages: (change: (images: DraftImage[]) => DraftImage[]) => void) {
    const toast = useToastMessage();
    const [progress, setProgress] = useState('');
    const [retouching, setRetouching] = useState<DraftImage | null>(null);

    const upload = async (files: File[]) => {
        const valid = files.filter((file) => {
            const problem = photoFileProblem(file);
            if (problem) toast.error(problem);
            return !problem;
        });
        for (const [index, file] of valid.entries()) {
            setProgress(`Subiendo ${index + 1} de ${valid.length}…`);
            try {
                const url = await uploadToStorage(createClient(), file, { bucket: BUCKET, compress: true });
                setImages((prev) => [...prev, { tempId: url, image_url: url, original_url: url, sort_order: prev.length }]);
            } catch (error) {
                console.error(`Error al subir ${file.name}:`, error);
                toast.error(`No se pudo subir ${file.name}`);
            }
        }
        setProgress('');
    };

    /** Un recorte de otro día se abre con su foto original, para que restaurar tenga de dónde sacar tela. */
    const retouch = async (image: DraftImage) => {
        if (image.original_url) return setRetouching(image);
        setProgress('Abriendo la foto…');
        const found = await findPhotoOriginal(image.image_url).catch((error) => {
            console.error('No se pudo recuperar la foto original:', error);
            return null;
        });
        setProgress('');
        setRetouching(found ? { ...image, original_url: found.original, original_placement: found.placement } : image);
    };

    const saveRetouch = async (blob: Blob, placement: Rect) => {
        if (!retouching) return;
        const original = retouching.original_url || retouching.image_url;
        try {
            const url = await uploadToStorage(createClient(), blobToFile(blob, 'recorte-galeria.png'), { bucket: BUCKET, compress: true });
            await savePhotoOriginal(url, { original, placement }).catch((error) => console.error('No se pudo recordar la foto original:', error));
            setImages((prev) =>
                prev.map((image) =>
                    image.tempId === retouching.tempId
                        ? { ...image, image_url: url, original_url: original, original_placement: placement, is_cutout: true }
                        : image
                )
            );
            toast.success('Foto retocada');
        } catch (error) {
            console.error('Error guardando la foto retocada:', error);
            toast.error('No se pudo guardar la foto retocada');
            throw error;
        }
    };

    const move = (tempId: string, step: 1 | -1) =>
        setImages((prev) => {
            const from = prev.findIndex((image) => image.tempId === tempId);
            const to = from + step;
            if (from < 0 || to < 0 || to >= prev.length) return prev;
            const next = [...prev];
            [next[from], next[to]] = [next[to], next[from]];
            return next;
        });

    const removeImage = (tempId: string) => setImages((prev) => prev.filter((image) => image.tempId !== tempId));

    return { images, progress, upload, retouching, retouch, closeRetouch: () => setRetouching(null), saveRetouch, move, removeImage };
}
