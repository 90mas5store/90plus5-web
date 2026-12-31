'use client';

import { useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';
import { blobToFile } from '@/lib/image/browserImage';
import { findPhotoOriginal, savePhotoOriginal } from '@/lib/image/photoOriginal';
import type { Rect } from '@/lib/images/photoFrame';
import { photoFileProblem } from '@/lib/images/photoUploadRules';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import { createClient } from '@/lib/supabase/client';

interface PhotoOriginal {
    url: string;
    placement: Rect | null;
}

const BUCKET = 'products';

/**
 * Subir una foto y recordar la original de su recorte.
 * `keepOriginal`: en productos el par se guarda, para poder retocar el recorte otro día.
 */
export function usePhotoUpload(value: string, onChange: (url: string) => void, keepOriginal: boolean) {
    const [supabase] = useState(createClient);
    const toast = useToastMessage();
    const [busy, setBusy] = useState<'uploading' | 'opening' | null>(null);
    const [original, setOriginal] = useState<PhotoOriginal | null>(null);

    // Si la foto cambió desde afuera, la original que se recordaba era de la anterior
    const [known, setKnown] = useState(value);
    if (value !== known) {
        setKnown(value);
        setOriginal(null);
    }
    const change = (url: string, from: PhotoOriginal | null) => {
        setKnown(url);
        setOriginal(from);
        onChange(url);
    };

    const upload = async (file: File | undefined) => {
        if (!file || busy) return;
        const problem = photoFileProblem(file);
        if (problem) return toast.error(problem);
        setBusy('uploading');
        try {
            const url = await uploadToStorage(supabase, file, { bucket: BUCKET, compress: true });
            change(url, { url, placement: null });
        } catch (error) {
            console.error('[foto] No se subió', error);
            toast.error('No se pudo subir la foto. Probá de nuevo.');
        } finally {
            setBusy(null);
        }
    };

    /** Un recorte de otro día se abre con su foto original, para que haya de dónde devolver tela. */
    const findOriginal = async () => {
        if (!keepOriginal || original) return;
        setBusy('opening');
        try {
            const found = await findPhotoOriginal(value);
            if (found) setOriginal({ url: found.original, placement: found.placement });
        } catch (error) {
            console.error('[foto] No se encontró la original', error);
        } finally {
            setBusy(null);
        }
    };

    const saveCutout = async (blob: Blob, placement: Rect) => {
        const from = original?.url || value;
        const url = await uploadToStorage(supabase, blobToFile(blob, 'recorte.png'), { bucket: BUCKET, compress: true });
        if (keepOriginal) {
            await savePhotoOriginal(url, { original: from, placement }).catch((error) => console.error('[foto] No se recordó la original', error));
        }
        change(url, { url: from, placement });
        toast.success('Foto lista. Falta guardar los cambios.');
    };

    return {
        busy,
        original,
        upload,
        findOriginal,
        saveCutout,
        remove: () => change('', null),
        restore: original && original.url !== value ? () => change(original.url, { url: original.url, placement: null }) : undefined,
    };
}
