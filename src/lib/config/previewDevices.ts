/** Pantallas de las vistas previas del admin: lo que queda visible, sin las barras del navegador. */
export const PREVIEW_DEVICES = {
    mobile: { label: 'Celular', width: 390, height: 720 },
    desktop: { label: 'PC', width: 1440, height: 800 },
} as const;

export type PreviewDevice = keyof typeof PREVIEW_DEVICES;
