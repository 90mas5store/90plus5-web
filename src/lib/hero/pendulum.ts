/** Una camisa colgada, como péndulo. Ángulos en grados, tiempo en cuadros de 1/60 s. */
export interface Pendulum {
    angle: number;
    speed: number;
    /** Cada camisa pesa distinto: ninguna se mece igual que la de al lado. */
    pull: number;
    gain: number;
}

/** Vaivén completo de ~1.3 s, que se apaga en unos cuatro. */
const PULL = 0.0065;
const FRICTION = 0.026;
/** Lo que una camisa empuja a su vecina. */
const COUPLING = 0.0014;
const MAX_ANGLE = 16;

/** Variación fija por posición (0 a 1), para que el orden no se note. */
const vary = (index: number, seed: number) => {
    const value = Math.sin((index + 1) * seed) * 43758.5453;
    return value - Math.floor(value);
};

export const createPendulum = (index: number): Pendulum => ({
    angle: 0,
    speed: 0,
    pull: PULL * (0.8 + vary(index, 12.9898) * 0.45),
    gain: 0.7 + vary(index, 78.233) * 0.6,
});

/** Avanza todas un paso. `push` es el tirón del gancho en este cuadro. Devuelve si alguna sigue en movimiento. */
export function swingAll(shirts: Pendulum[], push: number, step: number): boolean {
    const before = shirts.map(({ angle }) => angle);
    let isMoving = false;
    shirts.forEach((shirt, index) => {
        const left = before[index - 1] ?? before[index];
        const right = before[index + 1] ?? before[index];
        const force = -shirt.pull * shirt.angle + COUPLING * (left + right - 2 * shirt.angle);
        shirt.speed = (shirt.speed + force * step + push * shirt.gain) * Math.pow(1 - FRICTION, step);
        shirt.angle += shirt.speed * step;
        if (Math.abs(shirt.angle) > 0.04 || Math.abs(shirt.speed) > 0.004) isMoving = true;
        else shirt.angle = shirt.speed = 0;
    });
    return isMoving;
}

/** Tope suave: cerca del máximo frena en vez de chocar. */
export const softLimit = (angle: number) => MAX_ANGLE * Math.tanh(angle / MAX_ANGLE);
