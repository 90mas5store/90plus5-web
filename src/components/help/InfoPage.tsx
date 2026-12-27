import type { ReactNode } from 'react';

/** Marco de Ayuda y Contacto: mismo ancho, título y separación del encabezado. */
export default function InfoPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
    return (
        <div
            style={{ paddingTop: 'calc(var(--header-height, 4.5rem) + 1.5rem)' }}
            className="min-h-dvh bg-[#07080a] pb-16 px-4 sm:px-6 text-white"
        >
            <div className="mx-auto max-w-3xl">
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{title}</h1>
                <p className="mt-2 max-w-[60ch] text-sm sm:text-base leading-relaxed text-neutral-300">{intro}</p>
                {children}
            </div>
        </div>
    );
}
