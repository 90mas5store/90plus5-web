'use client';

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';

const BLANK_PAGE = '<!doctype html><html lang="es"><head></head><body></body></html>';

interface DeviceFrameProps {
    title: string;
    /** Medidas de la pantalla que se imita, en píxeles. */
    width: number;
    height: number;
    children: ReactNode;
}

/**
 * Una pantalla de verdad en miniatura: el contenido vive en su propio marco, así los estilos según el
 * ancho y el alto de la pantalla se comportan igual que en ese aparato. Después se reduce para que quepa.
 */
export default function DeviceFrame({ title, width, height, children }: DeviceFrameProps) {
    const holderRef = useRef<HTMLDivElement>(null);
    /** Vacío hasta medir el lugar: el marco se crea después, para no perder su aviso de carga. */
    const [scale, setScale] = useState<number>();
    const [screen, setScreen] = useState<HTMLElement | null>(null);

    useEffect(() => {
        const holder = holderRef.current;
        if (!holder) return;
        const observer = new ResizeObserver(() => setScale(Math.min(1, holder.clientWidth / width)));
        observer.observe(holder);
        return () => observer.disconnect();
    }, [width]);

    const dressScreen = ({ currentTarget }: SyntheticEvent<HTMLIFrameElement>) => {
        const page = currentTarget.contentDocument;
        if (!page) return;
        document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => page.head.append(page.importNode(node, true)));
        page.documentElement.className = document.documentElement.className;
        page.body.className = document.body.className;
        setScreen(page.body);
    };

    return (
        <div ref={holderRef} style={{ aspectRatio: `${width} / ${height}`, maxWidth: width }} className="relative mx-auto w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-black">
            {scale !== undefined && (
                <iframe
                    title={title}
                    srcDoc={BLANK_PAGE}
                    onLoad={dressScreen}
                    tabIndex={-1}
                    style={{ width, height, transform: `scale(${scale})` }}
                    className="absolute left-0 top-0 max-w-none origin-top-left border-0"
                />
            )}
            {screen && createPortal(children, screen)}
        </div>
    );
}
