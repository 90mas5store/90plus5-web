'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Palette } from 'lucide-react';
import ProductImage from '@/components/ProductImage';
import { SiblingColorOption } from '@/types/productCustomizer';

interface ProductColorwaySelectorProps {
    currentProductId: string;
    stepNumber: number | null;
    colorName?: string | null;
    colorHex?: string | null;
    siblings: SiblingColorOption[];
}

export default function ProductColorwaySelector({
    currentProductId,
    stepNumber,
    colorName,
    colorHex,
    siblings,
}: ProductColorwaySelectorProps) {
    const [hoveredColorLabel, setHoveredColorLabel] = useState<string | null>(null);

    const hasSiblingSelector = siblings.length > 1;
    const activeColorLabel =
        hoveredColorLabel ||
        colorName ||
        siblings.find((s) => s.id === currentProductId)?.color_name ||
        null;

    if (hasSiblingSelector) {
        return (
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-white/60">
                        {stepNumber ? `${stepNumber}. Elegí tu color` : 'Elegí tu color'}
                    </span>
                    {activeColorLabel && (
                        <span className="text-xs font-bold text-white/90 flex items-center gap-1.5">
                            {colorHex && !hoveredColorLabel && (
                                <span
                                    className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                                    style={{ backgroundColor: colorHex }}
                                />
                            )}
                            <span>{activeColorLabel}</span>
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-0.5">
                    {siblings.map((sib) => {
                        const isCurrent = sib.id === currentProductId;
                        const sibLabel = sib.color_name || sib.name;

                        const thumbContent = (
                            <>
                                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent z-10 pointer-events-none" />
                                {sib.image_url ? (
                                    <ProductImage
                                        src={sib.image_url}
                                        alt={sibLabel}
                                        sizes="72px"
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                ) : (
                                    <div
                                        className="w-full h-full flex items-center justify-center"
                                        style={{ backgroundColor: sib.color_hex || '#181a20' }}
                                    >
                                        <Palette className="w-4 h-4 text-white/60" />
                                    </div>
                                )}
                                {isCurrent && (
                                    <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center shadow-md z-20">
                                        <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                                    </div>
                                )}
                            </>
                        );

                        const sharedClasses = `relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border transition-all duration-200 group active:scale-95 ${
                            isCurrent
                                ? 'border-primary ring-1 ring-primary/50 bg-white/[0.08] shadow-[0_4px_18px_rgba(229,9,20,0.3)] cursor-default'
                                : 'border-white/10 bg-white/[0.03] hover:border-white/35 hover:bg-white/[0.07] cursor-pointer opacity-75 hover:opacity-100'
                        }`;

                        if (isCurrent) {
                            return (
                                <div
                                    key={sib.id}
                                    title={sibLabel}
                                    aria-label={`Color actual: ${sibLabel}`}
                                    className={sharedClasses}
                                >
                                    {thumbContent}
                                </div>
                            );
                        }

                        return (
                            <Link
                                key={sib.id}
                                href={`/producto/${sib.slug}`}
                                prefetch={true}
                                scroll={false}
                                title={`Cambiar a ${sibLabel}`}
                                aria-label={`Ver en color ${sibLabel}`}
                                onMouseEnter={() => setHoveredColorLabel(sibLabel)}
                                onMouseLeave={() => setHoveredColorLabel(null)}
                                className={sharedClasses}
                            >
                                {thumbContent}
                            </Link>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (colorName) {
        return (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                    Color
                </span>
                <span className="text-xs font-bold text-white flex items-center gap-2">
                    {colorHex && (
                        <span
                            className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                            style={{ backgroundColor: colorHex }}
                        />
                    )}
                    <span>{colorName}</span>
                </span>
            </div>
        );
    }

    return null;
}
