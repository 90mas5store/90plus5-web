type Guard = (go: () => void) => void;

let guard: Guard | null = null;

/** Una pantalla con cambios sin guardar pide pasar por ella antes de salir. */
export function setLeaveGuard(next: Guard | null) {
    guard = next;
}

/** Para navegar por código: sale enseguida o, si hay cambios sin guardar, pregunta primero. */
export function requestLeave(go: () => void) {
    if (guard) guard(go);
    else go();
}
