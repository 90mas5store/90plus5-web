import Image from 'next/image';
import type { ReactNode } from 'react';

/** Foto pequeña de una fila. Sin foto, un ícono o el cuadro vacío, para que los textos queden alineados. */
export default function Thumb({ image, children }: { image?: string | null; children?: ReactNode }) {
    return (
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/[0.04] text-neutral-400">
            {image ? <Image src={image} alt="" fill sizes="44px" className="object-cover" /> : children}
        </span>
    );
}
