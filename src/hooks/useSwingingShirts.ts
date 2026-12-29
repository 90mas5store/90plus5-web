import { useEffect, type RefObject } from 'react';
import { createPendulum, softLimit, swingAll } from '@/lib/hero/pendulum';

/** Cuánto mueve cada gesto a las camisas. */
const PAGE_PUSH = 0.075;
const RAIL_PUSH = 0.045;
const BRUSH_PUSH = 0.022;
const MAX_PUSH = 0.85;
const MAX_TURN = 14;
/** Velocidad que conserva la fila al soltarla con el mouse, por cuadro. */
const GLIDE = 0.95;
/** Menos que esto es un clic, no un arrastre. */
const DRAG_THRESHOLD = 6;

const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));

/**
 * Mece las camisas de la fila según lo que hace el cliente. Cada `[data-swing]` es un péndulo:
 * el tirón viene de arrancar o frenar (la página o la fila), y de rozarlas con el mouse.
 * También permite arrastrar la fila con el mouse; en celular el dedo ya la mueve.
 */
export function useSwingingShirts(ref: RefObject<HTMLElement>, isEnabled: boolean) {
    useEffect(() => {
        const rail = ref.current;
        if (!rail) return;
        const cloths = Array.from(rail.querySelectorAll<HTMLElement>('[data-swing]'));
        const shirts = cloths.map((_, index) => createPendulum(index));

        let frame = 0;
        let last = 0;
        let pageAt = window.scrollY;
        let railAt = rail.scrollLeft;
        let pageSpeed = 0;
        let railSpeed = 0;
        let drag: { x: number; from: number; moved: boolean } | null = null;
        let glide = 0;

        const draw = (now: number) => {
            const step = Math.min(2.5, last ? Math.max(0.4, (now - last) / 16.7) : 1);
            last = now;
            if (!drag && Math.abs(glide) > 0.3) {
                rail.scrollLeft += glide * step;
                glide *= Math.pow(GLIDE, step);
            }
            const nextPage = (window.scrollY - pageAt) / step;
            const nextRail = (rail.scrollLeft - railAt) / step;
            // Lo que tira de la camisa no es la velocidad, es el cambio: al arrancar se queda atrás, al frenar sigue de largo
            const push = limit((nextPage - pageSpeed) * PAGE_PUSH - (nextRail - railSpeed) * RAIL_PUSH, MAX_PUSH);
            pageAt = window.scrollY;
            railAt = rail.scrollLeft;
            const isMoving = swingAll(shirts, isEnabled ? push : 0, step) || Math.abs(nextPage) + Math.abs(nextRail) + Math.abs(glide) > 0.3;
            pageSpeed = nextPage;
            railSpeed = nextRail;
            cloths.forEach((cloth, index) => {
                cloth.style.transform = shirts[index].angle ? `rotate(${softLimit(shirts[index].angle).toFixed(2)}deg)` : '';
            });
            frame = isMoving ? requestAnimationFrame(draw) : 0;
        };
        const wake = () => {
            if (frame) return;
            last = 0;
            frame = requestAnimationFrame(draw);
        };
        const onPageScroll = () => {
            if (window.scrollY < rail.getBoundingClientRect().bottom + window.scrollY) wake();
            else pageAt = window.scrollY;
        };

        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            if (drag) {
                const moved = event.clientX - drag.x;
                if (!drag.moved && Math.abs(moved) > DRAG_THRESHOLD) {
                    drag.moved = true;
                    rail.setPointerCapture(event.pointerId);
                }
                if (drag.moved) {
                    glide = limit(-event.movementX, 40);
                    rail.scrollLeft = drag.from - moved;
                    wake();
                }
                return;
            }
            const item = (event.target as Element).closest('li');
            const index = item ? cloths.findIndex((cloth) => item.contains(cloth)) : -1;
            if (!item || index < 0 || !isEnabled) return;
            // Rozarla la empuja; y gira un poco hacia donde está el mouse
            shirts[index].speed -= limit(event.movementX * BRUSH_PUSH, 0.45);
            const { left, width } = item.getBoundingClientRect();
            item.style.setProperty('--turn', (((event.clientX - left) / width - 0.5) * 2 * MAX_TURN).toFixed(1));
            wake();
        };
        const onPointerOut = (event: PointerEvent) => {
            const item = (event.target as Element).closest('li');
            if (item && !item.contains(event.relatedTarget as Node | null)) item.style.removeProperty('--turn');
        };
        const onPointerDown = (event: PointerEvent) => {
            glide = 0;
            if (event.pointerType === 'mouse' && event.button === 0) drag = { x: event.clientX, from: rail.scrollLeft, moved: false };
        };
        const onPointerUp = () => {
            if (drag && !drag.moved) drag = null;
            // El clic llega después de soltar: se cancela ahí si fue un arrastre
            else setTimeout(() => (drag = null));
            if (!isEnabled) glide = 0;
            wake();
        };
        const onClick = (event: MouseEvent) => {
            if (drag?.moved) {
                event.preventDefault();
                event.stopPropagation();
            }
        };

        window.addEventListener('scroll', onPageScroll, { passive: true });
        rail.addEventListener('scroll', wake, { passive: true });
        rail.addEventListener('pointermove', onPointerMove);
        rail.addEventListener('pointerout', onPointerOut);
        rail.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointerup', onPointerUp);
        rail.addEventListener('click', onClick, true);
        return () => {
            window.removeEventListener('scroll', onPageScroll);
            rail.removeEventListener('scroll', wake);
            rail.removeEventListener('pointermove', onPointerMove);
            rail.removeEventListener('pointerout', onPointerOut);
            rail.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointerup', onPointerUp);
            rail.removeEventListener('click', onClick, true);
            cancelAnimationFrame(frame);
        };
    }, [ref, isEnabled]);
}
