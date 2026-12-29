export interface Patch {
    id: string;
    name: string;
    competition_id: string | null;
    category_id: string | null;
    active: boolean;
}

export interface Size {
    id: string;
    label: string;
    sort_order: number | null;
    category_id: string | null;
    gender: string | null;
    active: boolean;
    additional_cost: number;
}

export interface Team {
    id: string;
    name: string;
}

export interface Player {
    id: string;
    team_id: string;
    name: string;
    number: number;
    active: boolean;
}

export interface League {
    id: string;
    name: string;
}

export interface Category {
    id: string;
    name: string;
}

/** Para quién es una talla. Vacío es adulto, hombre o mujer. */
export const AUDIENCES = [
    { value: '', label: 'Adultos' },
    { value: 'man', label: 'Hombre' },
    { value: 'woman', label: 'Mujer' },
    { value: 'kid', label: 'Niños' },
] as const;

export const EMPTY_PATCH = { name: '', competition_id: '', category_id: '', active: true };

export const EMPTY_SIZE = { label: '', sort_order: '', category_id: '', gender: '', active: true, additional_cost: '' };

export const EMPTY_PLAYER = { name: '', number: '' };

export type StylesView = 'parches' | 'tallas' | 'dorsales';

export const STYLES_VIEWS: { value: StylesView; label: string }[] = [
    { value: 'parches', label: 'Parches' },
    { value: 'tallas', label: 'Tallas' },
    { value: 'dorsales', label: 'Dorsales' },
];
