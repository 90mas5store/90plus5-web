"use client";

import Link from "next/link";
import { HomeStylesSettings, DEFAULT_HOME_STYLES_SETTINGS } from "@/lib/homeStylesSettings";

interface HomeEditorialBentoProps {
    settings?: HomeStylesSettings;
}

/**
 * Guía de versiones como lista editorial (no grilla de tarjetas iguales):
 * cada versión es una fila con título grande, descripción y enlace de texto,
 * separadas por divisores finos. Misma estructura en móvil y PC.
 */
export default function HomeEditorialBento({ settings = DEFAULT_HOME_STYLES_SETTINGS }: HomeEditorialBentoProps) {
    if (settings && settings.enabled === false) {
        return null;
    }

    const rows = [settings.card1, settings.card2, settings.card3].filter(Boolean);

    return (
        <section aria-label="Guía de versiones y estilos de camisetas" className="py-8 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-12">
                {/* Encabezado editable desde el Admin */}
                <div>
                    <h2 className="text-xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
                        {settings.title}
                    </h2>
                    {settings.subtitle && (
                        <p className="text-white/80 text-sm sm:text-base mt-2 leading-relaxed">
                            {settings.subtitle}
                        </p>
                    )}
                </div>

                {/* Lista de versiones con divisores finos */}
                <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                    {rows.map((row) => (
                        <li key={row.id}>
                            <Link
                                href={row.href}
                                className="group grid gap-1.5 py-5 sm:py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-8"
                            >
                                <div>
                                    <h3 className="text-lg sm:text-2xl font-black text-white uppercase tracking-tight group-hover:text-primary transition-colors">
                                        {row.title}
                                    </h3>
                                    <p className="text-sm text-white/80 leading-relaxed mt-1 max-w-2xl">
                                        {row.subtitle}
                                    </p>
                                </div>
                                <span className="text-sm font-bold text-white underline decoration-white/30 underline-offset-4 group-hover:decoration-primary whitespace-nowrap">
                                    {row.buttonText} →
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
