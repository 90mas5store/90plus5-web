'use client';

import { useId, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import { ADD_BUTTON, HINT, LABEL, TEXT_BUTTON } from '@/components/admin/ui/styles';
import useToastMessage from '@/hooks/useToastMessage';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import { createClient } from '@/lib/supabase/client';

interface LogoUploadProps {
    value?: string;
    onChange: (url: string) => void;
    disabled?: boolean;
    folder?: 'teams' | 'brands' | 'general';
    label?: string;
    description?: string;
}

const MAX_MB = 5;
const ACCEPT = 'image/png,image/svg+xml,image/webp,image/jpeg,image/avif';

export default function LogoUpload({
    value = '',
    onChange,
    disabled = false,
    folder = 'teams',
    label = 'Escudo',
    description = 'PNG con fondo transparente, o SVG.',
}: LogoUploadProps) {
    const [supabase] = useState(createClient);
    const toast = useToastMessage();
    const fileRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const urlId = useId();

    const upload = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/') && !/\.(png|svg|webp|jpe?g|avif)$/i.test(file.name)) {
            return toast.error('Ese archivo no es una imagen. Usá PNG, SVG, WEBP o JPG.');
        }
        if (file.size > MAX_MB * 1024 * 1024) return toast.error(`La imagen pesa más de ${MAX_MB} MB.`);
        setUploading(true);
        try {
            onChange(await uploadToStorage(supabase, file, { folder }));
        } catch (error) {
            console.error('[logo]', error);
            toast.error('No se pudo subir la imagen. Volvé a intentar.');
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    return (
        <div className="space-y-2">
            <span className={`block ${LABEL}`}>{label}</span>
            <div className="flex items-center gap-4">
                <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/[0.04] text-xs text-neutral-500">
                    {value ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={value} alt="" className="h-full w-full object-contain p-2" />
                    ) : (
                        'Vacío'
                    )}
                </span>
                <div className="min-w-0">
                    <input ref={fileRef} type="file" accept={ACCEPT} onChange={(event) => upload(event.target.files?.[0])} className="hidden" />
                    <div className="flex flex-wrap items-center gap-x-3">
                        <button type="button" onClick={() => fileRef.current?.click()} disabled={disabled || uploading} aria-busy={uploading} className={ADD_BUTTON}>
                            <Upload aria-hidden className="h-4 w-4" />
                            {uploading ? 'Subiendo…' : value ? 'Cambiar' : 'Subir imagen'}
                        </button>
                        {value && (
                            <button type="button" onClick={() => onChange('')} disabled={disabled || uploading} className={TEXT_BUTTON}>
                                Quitar
                            </button>
                        )}
                    </div>
                    <p className={HINT}>{description}</p>
                </div>
            </div>
            <label htmlFor={urlId} className="sr-only">
                Enlace de la imagen
            </label>
            <input
                id={urlId}
                type="url"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder="O pegá el enlace de la imagen"
                disabled={disabled || uploading}
                className={CONTROL}
            />
        </div>
    );
}
