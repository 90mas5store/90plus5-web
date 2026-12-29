'use client';

import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import type { PhotoProduct, PhotoWork } from './usePhotoBatch';

interface PhotoReviewItemProps {
    product: PhotoProduct;
    work?: PhotoWork;
    busy: boolean;
    onApprove: () => void;
    onRetouch: () => void;
    onDiscard: () => void;
    onUndo: () => void;
}

const GHOST = 'text-xs sm:text-sm text-neutral-400 hover:text-white px-2 py-2 transition-colors disabled:opacity-50';

/** Foto con el mismo recorte y fondo de las tarjetas de la tienda. */
function Photo({ src, label, name }: { src: string; label: string; name: string }) {
    const alt = `${label}: ${name}`;
    return (
        <figure className="min-w-0">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-[#14161b]">
                {src.startsWith('blob:') ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={alt} className="h-full w-full object-cover" />
                ) : (
                    <Image src={src} alt={alt} fill sizes="(min-width: 1280px) 200px, (min-width: 640px) 25vw, 45vw" className="object-cover" />
                )}
            </div>
            <figcaption className="mt-1.5 text-xs text-neutral-400">{label}</figcaption>
        </figure>
    );
}

export default function PhotoReviewItem({ product, work, busy, onApprove, onRetouch, onDiscard, onUndo }: PhotoReviewItemProps) {
    const ready = work?.status === 'ready' ? work : null;
    const message =
        work?.status === 'manual' || work?.status === 'failed'
            ? work.message
            : work?.status === 'same'
              ? 'Ya tenía el tamaño correcto.'
              : work?.status === 'working'
                ? 'Preparando…'
                : null;

    return (
        <li className="min-w-0 space-y-3" aria-label={`${product.owner} ${product.name}`.trim()}>
            <p className="truncate text-sm font-bold text-white">
                {product.name}
                {product.owner && <span className="font-normal text-neutral-400"> · {product.owner}</span>}
            </p>
            <div className="grid grid-cols-2 gap-3">
                {!ready && product.previous && <Photo src={product.previous} label="Antes" name={product.name} />}
                <Photo src={product.image} label={ready ? 'Antes' : 'En la tienda'} name={product.name} />
                {ready && <Photo src={ready.preview} label="Después" name={product.name} />}
            </div>
            {message && <p className="text-xs text-neutral-400">{message}</p>}
            {ready ? (
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={onApprove} disabled={busy} className={PRIMARY}>
                        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                        Aprobar
                    </button>
                    <button type="button" onClick={onRetouch} disabled={busy} className={SECONDARY}>Retocar</button>
                    <button type="button" onClick={onDiscard} disabled={busy} className={GHOST}>Descartar</button>
                </div>
            ) : work?.status === 'manual' ? (
                <button type="button" onClick={onRetouch} className={SECONDARY}>Quitar fondo a mano</button>
            ) : product.previous && !work ? (
                <button type="button" onClick={onUndo} disabled={busy} className={SECONDARY}>
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    Volver a la anterior
                </button>
            ) : null}
        </li>
    );
}
