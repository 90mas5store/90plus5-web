'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { coverSlack, dragFocalPoint, type FocalPoint } from '@/lib/images/focalPoint';

/** Marca en la tienda el marco que recorta la foto. */
const PHOTO_BOX = '[data-photo-box]';

/** Lo que sobra de la foto en su marco. Si hay video, manda el video: es lo que ve el cliente. */
function measureSlack(root: HTMLElement, zoom: number): FocalPoint {
    const box = root.querySelector<HTMLElement>(PHOTO_BOX);
    const video = box?.querySelector('video');
    const image = box?.querySelector('img');
    if (!box) return { x: 0, y: 0 };
    const photo = video?.videoWidth
        ? { width: video.videoWidth, height: video.videoHeight }
        : { width: image?.naturalWidth ?? 0, height: image?.naturalHeight ?? 0 };
    return coverSlack(photo, { width: box.offsetWidth, height: box.offsetHeight }, zoom);
}

export interface DraggablePhotoProps {
    value: FocalPoint;
    onChange: (value: FocalPoint) => void;
    /** Cuánto está acercada: 1 es la foto justa para llenar el marco. */
    zoom: number;
    /** Avisa en qué sentidos se puede mover la foto en esta pantalla. */
    onSlack: (slack: FocalPoint) => void;
    children: ReactNode;
}

/** Una parte de la tienda donde la foto se acomoda arrastrándola. Los enlaces de adentro no responden. */
export default function DraggablePhoto({ value, onChange, zoom, onSlack, children }: DraggablePhotoProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const drag = useRef<{ x: number; y: number; from: FocalPoint; slack: FocalPoint } | null>(null);
    const [movesVertically, setMovesVertically] = useState(false);
    const reportSlack = useRef(onSlack);
    useEffect(() => {
        reportSlack.current = onSlack;
    });

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const measure = () => {
            const slack = measureSlack(root, zoom);
            setMovesVertically(slack.y > 0);
            reportSlack.current(slack);
        };
        // La foto y el video avisan al cargar, y el marco cambia de alto con las camisas
        root.addEventListener('load', measure, true);
        root.addEventListener('loadedmetadata', measure, true);
        const observer = new ResizeObserver(measure);
        observer.observe(root);
        return () => {
            root.removeEventListener('load', measure, true);
            root.removeEventListener('loadedmetadata', measure, true);
            observer.disconnect();
        };
    }, [zoom]);

    const start = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 || !rootRef.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, from: value, slack: measureSlack(rootRef.current, zoom) };
    };

    const move = (event: PointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        const { x, y, from, slack } = drag.current;
        onChange(dragFocalPoint(from, { x: event.clientX - x, y: event.clientY - y }, slack));
    };

    const stop = () => {
        drag.current = null;
    };

    return (
        <div
            ref={rootRef}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={stop}
            onPointerCancel={stop}
            className={`cursor-grab select-none active:cursor-grabbing ${movesVertically ? 'touch-none' : 'touch-pan-y'}`}
        >
            {/* React 18 no conoce `inert`: con "" pasa al HTML */}
            <div {...({ inert: '' } as object)}>{children}</div>
        </div>
    );
}
