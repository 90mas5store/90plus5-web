'use client';

import { motion, AnimatePresence } from '@/lib/motion';
import { Shirt, Footprints, CheckCircle2 } from 'lucide-react';
import ShareMorphButton from '@/components/ui/ShareMorphButton';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import type { SharePayload } from '@/lib/share';
import { buttonClass } from '@/lib/ui/button';

interface ProductActionButtonsProps {
    precioConRecargo: number;
    isAdding: boolean;
    shareCount: number | null;
    isShoe?: boolean;
    /** Anticipo, llegada y cambios: van justo debajo del botón de agregar. */
    terms?: React.ReactNode;
    onAddToCart: () => void;
    getShareData: () => SharePayload;
    onShare: () => void;
    onShareWhatsApp: () => void;
}

export default function ProductActionButtons({
    precioConRecargo,
    isAdding,
    shareCount,
    isShoe = false,
    terms,
    onAddToCart,
    getShareData,
    onShare,
    onShareWhatsApp,
}: ProductActionButtonsProps) {
    return (
        <div className="pt-2 space-y-2.5">
            {/* 1. ACCIÓN PRINCIPAL ÚNICA — Foco dominante */}
            <button
                id="main-add-to-cart"
                type="button"
                onClick={onAddToCart}
                disabled={isAdding || precioConRecargo <= 0}
                className={buttonClass('primary', 'md', 'w-full')}
            >
                <AnimatePresence mode="wait" initial={false}>
                    {isAdding ? (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="flex items-center gap-2"
                        >
                            <CheckCircle2 className="w-5 h-5 animate-spin shrink-0" />
                            <span>AGREGANDO AL PEDIDO...</span>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="idle"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="flex items-center gap-2"
                        >
                            {precioConRecargo > 0 ? (
                                <>
                                    {isShoe ? (
                                        <Footprints className="w-5 h-5 shrink-0" />
                                    ) : (
                                        <Shirt className="w-5 h-5 shrink-0" />
                                    )}
                                    <span>AGREGAR AL PEDIDO</span>
                                </>
                            ) : (
                                <span>NO DISPONIBLE</span>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </button>

            {precioConRecargo > 0 && terms}

            {/* 2. ACCIÓN SECUNDARIA CALMADA — Pedir por WhatsApp (sin borde neón que compita) */}
            <button
                type="button"
                onClick={onShareWhatsApp}
                className={buttonClass('secondary', 'md', 'w-full')}
            >
                <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
                <span>Pedir por WhatsApp</span>
            </button>

            {/* 3. ACCIÓN TERCIARIA / UTILITARIA — Compartir (el menú crece sobre los botones) */}
            <div className="flex flex-col items-center gap-2 pt-1">
                <ShareMorphButton getShareData={getShareData} onShare={onShare} placement="top" />

                {shareCount !== null && shareCount >= 5 && (
                    <span className="text-[11px] text-white/40 font-medium">
                        {shareCount} aleros ya {isShoe ? 'los' : 'la'} compartieron
                    </span>
                )}
            </div>
        </div>
    );
}
