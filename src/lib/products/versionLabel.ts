/**
 * Nombre visible de una versión. La base de datos guarda "Player", "Fan" y "Estandar";
 * al cliente siempre se le dice Jugador y Aficionado. Los ids y el carrito conservan el valor original.
 */
export const VERSION_NAMES = { player: 'Jugador', fan: 'Aficionado' } as const;

export function isStandardVersion(version?: string | null): boolean {
    return !version?.trim() || /^est[aá]ndar$/i.test(version.trim());
}

export function formatVersionLabel(version?: string | null): string {
    const label = version?.trim() ?? '';
    if (isStandardVersion(label)) return 'Estándar';
    return label
        .replace(/\bplayer\b/gi, VERSION_NAMES.player)
        .replace(/\bfan\b/gi, VERSION_NAMES.fan);
}
