import type { LockerShirt } from './lockerRoom';

const COUNT = 8;
/** Texto vacío que ocupa su renglón. */
const BLANK_LINE = '\u00a0';

const svg = (body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" ${body}</svg>`)}`;
const SHIRT = svg('viewBox="0 0 75 100"><path fill="#2a2d35" d="M25 2 4 14 0 38l13 3v57h49V41l13-3-4-24L50 2c-3 7-22 7-25 0Z"/>');
const CREST = svg('viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2a2d35"/>');

/** Camisas de muestra para el admin: ocupan lo mismo que las de verdad mientras no se eligen. */
export const PLACEHOLDER_SHIRTS: LockerShirt[] = Array.from({ length: COUNT }, (_, index) => ({
    id: `muestra-${index}`,
    team: BLANK_LINE,
    model: BLANK_LINE,
    logo: CREST,
    image: SHIRT,
    ratio: 0.75,
    href: '#',
}));
