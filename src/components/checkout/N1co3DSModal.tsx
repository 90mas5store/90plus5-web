'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from '@/lib/motion';
import { useModalDialog } from '@/hooks/useModalDialog';
import { Loader2, ShieldCheck, X } from 'lucide-react';

interface N1co3DSModalProps {
    isOpen: boolean;
    authenticationUrl: string | null;
    authenticationId: string | null;
    isFinalizing: boolean;
    onSuccess: (authenticationId: string) => void;
    onFailure: (message: string) => void;
    onCancel: () => void;
}

export default function N1co3DSModal({
    isOpen,
    authenticationUrl,
    authenticationId,
    isFinalizing,
    onSuccess,
    onFailure,
    onCancel,
}: N1co3DSModalProps) {
    const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
    const handledRef = useRef(false);
    // Mientras se confirma el cobro no se puede cancelar, tampoco con Escape
    const dialogRef = useModalDialog<HTMLDivElement>(isOpen && Boolean(authenticationUrl), () => {
        if (!isFinalizing) onCancel();
    });
    const iframeLoaded = Boolean(isOpen && authenticationUrl && loadedUrl === authenticationUrl);

    useEffect(() => {
        handledRef.current = false;
    }, [isOpen, authenticationUrl]);

    useEffect(() => {
        if (!isOpen || !authenticationUrl || !authenticationId) return;

        let expectedOrigin = '';
        try {
            expectedOrigin = new URL(authenticationUrl).origin;
        } catch {
            return;
        }

        const handleMessage = (event: MessageEvent) => {
            if (event.origin !== expectedOrigin) return;
            if (handledRef.current) return;

            let payload: Record<string, unknown> | null = null;
            if (typeof event.data === 'string') {
                try {
                    const parsed = JSON.parse(event.data);
                    if (parsed && typeof parsed === 'object') {
                        payload = parsed as Record<string, unknown>;
                    }
                } catch {
                    return;
                }
            } else if (event.data && typeof event.data === 'object') {
                payload = event.data as Record<string, unknown>;
            }

            if (!payload) return;

            const messageType = String(payload.MessageType || payload.messageType || payload.type || '').toLowerCase();
            const status = String(payload.Status || payload.status || '').toUpperCase();
            const returnedAuthId =
                (typeof payload.authenticationId === 'string' && payload.authenticationId) ||
                (typeof payload.AuthenticationId === 'string' && payload.AuthenticationId) ||
                authenticationId;

            if (messageType === 'authentication.complete' || messageType === '3ds.complete') {
                handledRef.current = true;
                if (status === 'SUCCESS' || status === 'SUCCEEDED' || status === 'AUTHENTICATED') {
                    onSuccess(returnedAuthId);
                } else {
                    const msg =
                        (typeof payload.Message === 'string' && payload.Message) ||
                        (typeof payload.message === 'string' && payload.message) ||
                        'La verificación 3D Secure no fue aprobada por tu banco.';
                    onFailure(msg);
                }
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [isOpen, authenticationUrl, authenticationId, onSuccess, onFailure]);

    return (
        <AnimatePresence>
            {isOpen && authenticationUrl && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
                >
                    <motion.div
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="payment-3ds-title"
                        tabIndex={-1}
                        initial={{ opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                        className="relative w-full max-w-lg rounded-2xl bg-[#0d0e12] border border-white/10 shadow-2xl overflow-hidden flex flex-col outline-none"
                    >
                        {/* Specular top highlight */}
                        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

                        {/* Header */}
                        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                                    <ShieldCheck className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 id="payment-3ds-title" className="text-sm font-black uppercase tracking-tight text-white">
                                        Verificación 3D Secure
                                    </h3>
                                    <p className="text-xs text-zinc-400">
                                        Confirmá la operación con tu banco emisor
                                    </p>
                                </div>
                            </div>

                            {!isFinalizing && (
                                <button
                                    type="button"
                                    onClick={onCancel}
                                    aria-label="Cancelar verificación"
                                    className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        {/* Body / Iframe */}
                        <div className="relative w-full h-[520px] sm:h-[560px] bg-white">
                            {(!iframeLoaded || isFinalizing) && (
                                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#0d0e12]/95 text-white px-6 text-center">
                                    <Loader2 className="w-7 h-7 text-primary animate-spin" />
                                    <p className="text-sm font-bold">
                                        {isFinalizing
                                            ? 'Finalizando tu cobro seguro...'
                                            : 'Conectando con la verificación de tu banco...'}
                                    </p>
                                    <p className="text-xs text-zinc-400">
                                        No cierres ni recargues esta ventana.
                                    </p>
                                </div>
                            )}

                            <iframe
                                src={authenticationUrl}
                                title="Verificación 3D Secure"
                                onLoad={() => setLoadedUrl(authenticationUrl)}
                                allow="payment"
                                className="w-full h-full border-0"
                            />
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
