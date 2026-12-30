'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { motion, AnimatePresence } from '@/lib/motion';
import { triggerHaptic } from '@/components/header/haptics';
import { HEADER_ICON_BUTTON } from '@/components/header/styles';
import MobileSearch from '@/components/search/MobileSearch';
import SearchBar from '@/components/ui/SearchBar';
import { useBackToClose } from '@/hooks/useBackToClose';
import { useClientValue, subscribeToWindowEvents } from '@/hooks/useClientValue';
import { useFitAboveKeyboard } from '@/hooks/useFitAboveKeyboard';
import { useModalDialog } from '@/hooks/useModalDialog';
import { usePrefersReducedMotion } from '@/hooks/useOptimization';
import { readCatalogParams } from '@/lib/seo/catalogRoutes';

/** Ancho a partir del cual el buscador usa la versión de escritorio (coincide con `md:` de Tailwind). */
const MOBILE_BREAKPOINT_PX = 768;
const PLACEHOLDER = 'Buscar equipo, jugador, liga…';
const subscribeToResize = subscribeToWindowEvents('resize');

function getShortcutLabel(): string {
    const isMac = /mac/i.test(navigator.platform ?? '') || /mac/i.test(navigator.userAgent ?? '');
    return isMac ? '⌘K' : 'Ctrl K';
}

interface SearchTriggerProps {
    isOpen: boolean;
    onOpen: () => void;
    onClose: () => void;
    /** En el teléfono la lupa solo va arriba donde no hay barra de abajo */
    showOnMobile: boolean;
}

export default function SearchTrigger({ isOpen, onOpen, onClose, showOnMobile }: SearchTriggerProps) {
    // Valores del navegador leídos sin setState en efectos (seguros para hidratación)
    const mounted = useClientValue(() => true, false);
    const isMobile = useClientValue(() => window.innerWidth < MOBILE_BREAKPOINT_PX, false, subscribeToResize);
    const shortcutKey = useClientValue(getShortcutLabel, 'Ctrl K');
    const prefersReducedMotion = usePrefersReducedMotion();
    const pageQuery = readCatalogParams(useSearchParams()).query ?? '';

    // Al abrir en una página de resultados, el campo trae esa búsqueda para poder corregirla
    const [value, setValue] = useState('');
    const [wasOpen, setWasOpen] = useState(isOpen);
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        if (isOpen) setValue(pageQuery);
    }

    const open = useCallback(() => {
        triggerHaptic(12);
        onOpen();
    }, [onOpen]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                (isOpen ? onClose : open)();
            } else if (event.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, open, onClose]);

    const isFullScreen = isOpen && isMobile;
    const mobileInputRef = useRef<HTMLInputElement>(null);
    const dialogRef = useModalDialog<HTMLDivElement>(isFullScreen, onClose, mobileInputRef);
    useBackToClose(isFullScreen, onClose);
    useFitAboveKeyboard(dialogRef, isFullScreen);
    useEffect(() => {
        if (isFullScreen) mobileInputRef.current?.select();
    }, [isFullScreen]);

    const slide = prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 };
    const spring = prefersReducedMotion ? { duration: 0.15 } : ({ type: 'spring', damping: 30, stiffness: 350, mass: 0.8 } as const);
    const searchProps = { value, onChange: setValue, onClose, placeholder: PLACEHOLDER };

    return (
        <div className="relative flex items-center">
            <div className="hidden items-center md:flex">
                {/* Un solo botón: icono en tablet y campo desde 1280 px, donde cabe */}
                <button
                    type="button"
                    onClick={open}
                    aria-label="Buscar productos"
                    className={`${HEADER_ICON_BUTTON} xl:w-[250px] xl:justify-start xl:gap-2.5 xl:px-4 ${isOpen ? 'invisible' : ''}`}
                >
                    <Search className="h-4 w-4 shrink-0" />
                    <span className="hidden flex-1 truncate text-left text-sm text-white/60 xl:block">{PLACEHOLDER}</span>
                    <kbd className="hidden shrink-0 font-mono text-xs text-white/50 xl:block">{shortcutKey}</kbd>
                </button>
                {/* Se abre sobre el lugar del menú, sin empujar el encabezado, y listo para escribir desde el primer instante */}
                {isOpen && !isMobile && (
                    <motion.div
                        initial={{ width: 220, opacity: 0 }}
                        animate={{ width: 460, opacity: 1 }}
                        transition={spring}
                        className="absolute inset-y-0 right-0 z-50 my-auto h-12"
                    >
                        <SearchBar {...searchProps} />
                    </motion.div>
                )}
            </div>

            {showOnMobile && (
                <button type="button" onClick={open} aria-label="Buscar productos" className={`${HEADER_ICON_BUTTON} md:hidden`}>
                    <Search className="h-4 w-4" />
                </button>
            )}

            {mounted && isMobile &&
                createPortal(
                    <AnimatePresence>
                        {isOpen && (
                            <motion.div
                                ref={dialogRef}
                                role="dialog"
                                aria-modal="true"
                                aria-label="Buscar productos"
                                tabIndex={-1}
                                initial={slide}
                                animate={{ opacity: 1, y: 0 }}
                                exit={slide}
                                transition={spring}
                                className="group/search fixed inset-x-0 top-0 z-[120] flex h-[100dvh] flex-col bg-[#090a0f] pt-[env(safe-area-inset-top,0px)] outline-none md:hidden"
                            >
                                <MobileSearch {...searchProps} inputRef={mobileInputRef} />
                            </motion.div>
                        )}
                    </AnimatePresence>,
                    document.body
                )}
        </div>
    );
}
