/** Para una sección sobre la que no debe flotar nada: la marca viaja en el HTML, antes de que cargue el código. */
export const QUIET_ZONE = { 'data-quiet-zone': 'on' } as const;

/** Para lo que flota: se esconde mientras haya una sección marcada. La marca la apaga `useQuietZone`. */
export const HIDDEN_IN_QUIET_ZONE =
    '[body:has([data-quiet-zone=on])_&]:invisible [body:has([data-quiet-zone=on])_&]:opacity-0';
