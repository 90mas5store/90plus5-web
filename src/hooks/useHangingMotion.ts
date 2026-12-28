import { useEffect, useState, type RefObject } from 'react';

/** Cuánto hay que bajar (en pantallas) para que las camisas queden descubiertas: un gesto corto. */
const REVEAL_SCREENS = 0.32;
const FOLLOW = 0.16;
const SPRING = { stiffness: 0.045, damping: 0.09, push: 0.035, max: 7 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Mueve el hero con el scroll, sin volver a dibujar React: escribe variables CSS en el elemento.
 *   --shift   px bajados, suavizados (parallax de la foto)
 *   --reveal  0 a 1: qué tan descubiertas están las camisas
 *   --swing   grados: las camisas se mecen con la velocidad del scroll y se calman solas
 * Devuelve si el cliente ya está viendo las camisas.
 */
export function useHangingMotion(ref: RefObject<HTMLElement>, isEnabled: boolean): boolean {
    const [isRevealed, setIsRevealed] = useState(false);

    useEffect(() => {
        const stage = ref.current;
        if (!stage) return;
        if (!isEnabled) {
            stage.style.setProperty('--reveal', '1');
            return () => void stage.style.removeProperty('--reveal');
        }

        let frame = 0;
        let last = 0;
        let position = window.scrollY;
        let swing = 0;
        let speed = 0;

        const draw = (now: number) => {
            const step = Math.min(3, last ? (now - last) / 16.7 : 1);
            last = now;
            const before = position;
            position += (window.scrollY - position) * (1 - Math.pow(1 - FOLLOW, step));
            speed += ((position - before) * SPRING.push - swing * SPRING.stiffness - speed * SPRING.damping) * step;
            swing = clamp(swing + speed * step, -SPRING.max, SPRING.max);

            const isStill = Math.abs(window.scrollY - position) < 0.3 && Math.abs(swing) < 0.03 && Math.abs(speed) < 0.01;
            if (isStill) {
                position = window.scrollY;
                swing = 0;
                speed = 0;
            }
            stage.style.setProperty('--shift', position.toFixed(1));
            stage.style.setProperty('--reveal', clamp(position / (window.innerHeight * REVEAL_SCREENS), 0, 1).toFixed(3));
            stage.style.setProperty('--swing', swing.toFixed(2));
            frame = isStill ? 0 : requestAnimationFrame(draw);
        };

        const onScroll = () => {
            setIsRevealed(window.scrollY > window.innerHeight * REVEAL_SCREENS * 0.5);
            // Fuera de pantalla no hay nada que mover
            if (frame || window.scrollY > stage.offsetTop + stage.offsetHeight) return;
            last = 0;
            frame = requestAnimationFrame(draw);
        };

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            cancelAnimationFrame(frame);
        };
    }, [ref, isEnabled]);

    return isRevealed;
}
