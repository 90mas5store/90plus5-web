'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Check, Link2, Mail, Share2 } from 'lucide-react';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import { SHARE_COPY } from '@/lib/config/share';
import {
    buildEmailShareUrl,
    buildWhatsAppShareUrl,
    copyText,
    type ShareChannel,
    type SharePayload,
} from '@/lib/share';

interface ShareMorphButtonProps {
    /** Se lee al abrir, para compartir el estado actual (talla, dorsal, marcador…). */
    getShareData: () => SharePayload;
    onShare?: (channel: ShareChannel) => void;
    /** Hacia dónde crece el menú. */
    placement?: 'top' | 'bottom';
    /** Borde que se mantiene fijo al crecer. */
    align?: 'center' | 'end';
}

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';
const FEEDBACK_MS = 2500;

const ITEM_CLASS =
    'flex h-[60px] w-full items-center gap-3 rounded-[10px] px-4 text-sm font-bold text-white/90 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:bg-white/[0.08] focus-visible:!outline-offset-[-2px] cursor-pointer';

/**
 * Botón «Compartir» que se transforma en su propio menú: el mismo contenedor pasa de
 * 136×46 a 240×196 con resorte. Se cierra con Esc, al elegir o al tocar afuera.
 */
export default function ShareMorphButton({
    getShareData,
    onShare,
    placement = 'bottom',
    align = 'center',
}: ShareMorphButtonProps) {
    const [open, setOpen] = useState(false);
    const [data, setData] = useState<SharePayload | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'copied' | 'error'>('idle');
    // Con mouse o dedo el foco vuelve al botón igual, pero sin el contorno de teclado.
    const [quietFocus, setQuietFocus] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const menuId = useId();

    const focusTrigger = useCallback(() => {
        triggerRef.current?.focus({ preventScroll: true });
    }, []);

    const close = useCallback(() => {
        setOpen(false);
        focusTrigger();
    }, [focusTrigger]);

    const getItems = () =>
        Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

    useEffect(() => () => clearTimeout(feedbackTimer.current), []);

    useEffect(() => {
        if (!open) return;
        getItems()[0]?.focus({ preventScroll: true });

        // En fase de captura: Esc cierra solo el menú, no el modal que lo contenga.
        const handleKeyDown = (event: globalThis.KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            close();
        };

        const handlePointerUp = (event: PointerEvent) => {
            const target = event.target as Element;
            if (rootRef.current?.contains(target)) return;
            setOpen(false);
            // Si tocó otro control, el foco es de ese control. El diferido evita que
            // el mousedown emulado en táctil lo mueva después.
            if (!target.closest(FOCUSABLE)) setTimeout(focusTrigger, 0);
        };

        window.addEventListener('keydown', handleKeyDown, true);
        document.addEventListener('pointerup', handlePointerUp, true);
        return () => {
            window.removeEventListener('keydown', handleKeyDown, true);
            document.removeEventListener('pointerup', handlePointerUp, true);
        };
    }, [open, close, focusTrigger]);

    const handleOpen = (event: MouseEvent) => {
        // detail es 0 cuando el clic viene de Enter o Espacio.
        setQuietFocus(event.detail > 0);
        clearTimeout(feedbackTimer.current);
        setFeedback('idle');
        setData(getShareData());
        setOpen(true);
    };

    const choose = (channel: ShareChannel) => {
        onShare?.(channel);
        close();
    };

    const handleCopy = async () => {
        if (!data) return;
        choose('copy');
        const copied = await copyText(data.url);
        focusTrigger();
        setFeedback(copied ? 'copied' : 'error');
        feedbackTimer.current = setTimeout(() => setFeedback('idle'), FEEDBACK_MS);
    };

    const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        // Tab cierra y deja que el navegador avance desde el botón.
        if (event.key === 'Tab') {
            close();
            return;
        }
        const items = getItems();
        const current = items.indexOf(document.activeElement as HTMLElement);
        const next = {
            ArrowDown: (current + 1) % items.length,
            ArrowUp: (current - 1 + items.length) % items.length,
            Home: 0,
            End: items.length - 1,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        items[next]?.focus();
    };

    const edge = placement === 'top' ? 'bottom-0' : 'top-0';

    return (
        <div
            ref={rootRef}
            className={`relative z-30 h-[46px] w-[136px] shrink-0 ${quietFocus ? '[&_*]:!outline-none' : ''}`}
            onKeyDown={(event) => {
                if (event.key !== 'Escape') setQuietFocus(false);
            }}
            // Al llegar con Tab, la tecla se suelta ya sobre el botón.
            onKeyUp={(event) => {
                if (event.key === 'Tab') setQuietFocus(false);
            }}
            // Evita que un contenedor arrastrable (hoja modal) capture el gesto.
            onPointerDown={(event) => event.stopPropagation()}
        >
            <div
                className={`absolute ${edge} ${
                    align === 'end' ? 'right-0' : 'left-1/2 -translate-x-1/2'
                } overflow-hidden border transition-[width,height,border-radius,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(.3,1.35,.5,1)] motion-reduce:transition-none ${
                    open
                        ? 'h-[196px] w-[240px] rounded-[18px] border-white/[0.12] bg-[#14161d] shadow-[0_20px_50px_rgba(0,0,0,0.6)]'
                        : 'h-[46px] w-[136px] rounded-[14px] border-transparent bg-transparent'
                }`}
            >
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={handleOpen}
                    tabIndex={open ? -1 : 0}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    aria-controls={menuId}
                    className={`absolute inset-0 flex items-center justify-center rounded-[inherit] text-xs font-bold text-white/70 hover:text-white focus-visible:!outline-offset-[-3px] cursor-pointer ${
                        open ? 'pointer-events-none' : ''
                    }`}
                >
                    <span
                        className={`flex items-center gap-1.5 whitespace-nowrap transition-[opacity,filter] duration-200 ${
                            open ? 'opacity-0 blur-[6px] motion-reduce:blur-none' : 'opacity-100'
                        } ${feedback === 'copied' ? 'text-emerald-400' : ''}`}
                    >
                        {feedback === 'copied' ? (
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span aria-live="polite">
                            {feedback === 'copied'
                                ? SHARE_COPY.copied
                                : feedback === 'error'
                                  ? SHARE_COPY.copyFailed
                                  : SHARE_COPY.trigger}
                        </span>
                    </span>
                </button>

                <div
                    ref={menuRef}
                    id={menuId}
                    role="menu"
                    aria-label={SHARE_COPY.menuLabel}
                    onKeyDown={handleMenuKeyDown}
                    className={`absolute ${edge} left-1/2 w-[238px] -translate-x-1/2 p-[7px] ${
                        open
                            ? 'visible opacity-100 blur-none [transition:opacity_220ms_ease_120ms,filter_220ms_ease_120ms,visibility_0s]'
                            : 'invisible opacity-0 blur-[4px] motion-reduce:blur-none [transition:opacity_100ms_ease,filter_100ms_ease,visibility_0s_linear_100ms]'
                    }`}
                >
                    <button type="button" role="menuitem" tabIndex={-1} onClick={handleCopy} className={ITEM_CLASS}>
                        <Link2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                        {SHARE_COPY.copyLink}
                    </button>
                    <a
                        role="menuitem"
                        tabIndex={-1}
                        href={data ? buildWhatsAppShareUrl(data) : undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => choose('whatsapp')}
                        className={ITEM_CLASS}
                    >
                        <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#25D366]" />
                        {SHARE_COPY.whatsapp}
                    </a>
                    <a
                        role="menuitem"
                        tabIndex={-1}
                        href={data ? buildEmailShareUrl(data) : undefined}
                        onClick={() => choose('email')}
                        className={ITEM_CLASS}
                    >
                        <Mail className="h-5 w-5 shrink-0" aria-hidden="true" />
                        {SHARE_COPY.email}
                    </a>
                </div>
            </div>
        </div>
    );
}
