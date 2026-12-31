'use client';

import { useState } from 'react';
import { Film, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { ADD_BUTTON, HINT, LABEL, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import { ADMIN_PREVIEW_WIDTH, getOptimizedImageUrl } from '@/lib/images/variants';
import { createClient } from '@/lib/supabase/client';

interface MediaFieldProps {
    label: string;
    hint?: string;
    type: 'image' | 'video';
    value?: string;
    onChange: (url: string) => void;
    /** Logos: se ven completos. */
    contain?: boolean;
}

const ACCEPT = { image: { 'image/*': [] }, video: { 'video/*': [] } };
const ICON = { image: ImageIcon, video: Film };

/** Una foto o un video: se toca o se arrastra, y los botones quedan siempre a la vista. */
export default function MediaField({ label, hint, type, value, onChange, contain = false }: MediaFieldProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [supabase] = useState(createClient);
    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        accept: ACCEPT[type],
        maxFiles: 1,
        disabled: isUploading,
        onDrop: async ([file]) => {
            if (!file) return;
            setIsUploading(true);
            try {
                onChange(await uploadToStorage(supabase, file, { folder: 'banners', compress: true }));
            } catch (error) {
                toast.error(error instanceof Error ? error.message : 'No se pudo subir el archivo');
            } finally {
                setIsUploading(false);
            }
        },
    });
    const Icon = ICON[type];
    const fit = contain ? 'object-contain p-3' : 'object-cover';

    return (
        <div>
            <p className={LABEL}>{label}</p>
            <div className="mt-1.5 grid grid-cols-[9rem_minmax(0,1fr)] items-center gap-4">
                <div
                    {...getRootProps({ 'aria-label': value ? `Cambiar ${label.toLowerCase()}` : `Subir ${label.toLowerCase()}` })}
                    className={`flex aspect-video cursor-pointer items-center justify-center overflow-hidden rounded-xl text-neutral-400 transition-colors ${isDragActive ? 'bg-white/20' : 'bg-white/[0.04] hover:bg-white/[0.08]'}`}
                >
                    <input {...getInputProps()} />
                    {isUploading ? (
                        <Loader2 aria-hidden className="h-5 w-5 animate-spin" />
                    ) : !value ? (
                        <Icon aria-hidden className="h-5 w-5" />
                    ) : type === 'video' ? (
                        <video src={value} className={`h-full w-full ${fit}`} autoPlay loop muted playsInline />
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={getOptimizedImageUrl(value, ADMIN_PREVIEW_WIDTH)} alt="" className={`h-full w-full ${fit}`} />
                    )}
                </div>
                <div className="flex flex-col items-start">
                    <button type="button" onClick={open} disabled={isUploading} className={ADD_BUTTON}>
                        {isUploading ? 'Subiendo…' : value ? 'Cambiar' : 'Subir'}
                    </button>
                    {value && !isUploading && (
                        <button type="button" onClick={() => onChange('')} className={TEXT_BUTTON}>
                            Quitar
                        </button>
                    )}
                </div>
            </div>
            {hint && <p className={`mt-1.5 ${HINT}`}>{hint}</p>}
        </div>
    );
}
