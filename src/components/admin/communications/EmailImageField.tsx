'use client';

import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { SECONDARY } from '@/components/admin/surfaces';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import { createClient } from '@/lib/supabase/client';

const MAX_MB = 5;

/** Foto grande de arriba del correo. Es opcional. */
export default function EmailImageField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
    const input = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);

    const upload = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/') || file.size > MAX_MB * 1024 * 1024) {
            toast.error(`Elegí una imagen de hasta ${MAX_MB} MB`);
            return;
        }
        setUploading(true);
        try {
            onChange(await uploadToStorage(createClient(), file, { bucket: 'products', folder: 'communications' }));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo subir la imagen');
        } finally {
            setUploading(false);
            if (input.current) input.current.value = '';
        }
    };

    return (
        <div>
            <p className="text-xs font-semibold text-neutral-300">Foto de arriba (opcional)</p>
            <input ref={input} type="file" accept="image/*" className="hidden" aria-label="Foto de arriba" onChange={(event) => upload(event.target.files?.[0])} />
            <div className="mt-1.5 flex items-center gap-4">
                <button type="button" disabled={uploading} onClick={() => input.current?.click()} className={SECONDARY}>
                    {uploading ? 'Subiendo…' : value ? 'Cambiar foto' : 'Subir foto'}
                </button>
                {value && (
                    <button type="button" onClick={() => onChange('')} className="min-h-9 text-xs font-semibold text-neutral-400 hover:text-white">
                        Quitar
                    </button>
                )}
            </div>
        </div>
    );
}
