export interface DiscountCode {
    id: string;
    code: string;
    description: string | null;
    discount_pct: number;
    category_ids: string[];
    league_ids: string[];
    team_ids: string[];
    max_uses: number | null;
    used_count: number;
    expires_at: string | null;
    active: boolean;
}

export interface DiscountUse {
    id: string;
    order_id: string;
    customer_email: string;
    discount_amount: number;
    created_at: string;
    discount_codes: { code: string; discount_pct: number } | null;
}

/** El cupón tal como se escribe en la ventana. */
export interface DiscountForm {
    id: string | null;
    code: string;
    description: string;
    discount_pct: string;
    category_ids: string[];
    league_ids: string[];
    team_ids: string[];
    max_uses: string;
    expires_at: string;
    active: boolean;
}

const MINUTE = 60_000;
/** Sin letras ni números que se confundan al escribirlos. */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;

/** Fecha guardada (UTC) → hora local para el campo. Al guardar vuelve a UTC, sin correrse. */
export function toLocalInput(iso: string | null) {
    if (!iso) return '';
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * MINUTE).toISOString().slice(0, 16);
}

export const randomCode = () => Array.from({ length: CODE_LENGTH }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export const newDiscount = (): DiscountForm => ({
    id: null,
    code: '',
    description: '',
    discount_pct: '10',
    category_ids: [],
    league_ids: [],
    team_ids: [],
    max_uses: '',
    expires_at: '',
    active: true,
});

export const toForm = (discount: DiscountCode): DiscountForm => ({
    id: discount.id,
    code: discount.code,
    description: discount.description ?? '',
    discount_pct: String(discount.discount_pct),
    category_ids: discount.category_ids ?? [],
    league_ids: discount.league_ids ?? [],
    team_ids: discount.team_ids ?? [],
    max_uses: discount.max_uses ? String(discount.max_uses) : '',
    expires_at: toLocalInput(discount.expires_at),
    active: discount.active,
});

export const toPayload = (form: DiscountForm) => ({
    code: form.code.trim().toUpperCase(),
    description: form.description.trim(),
    discount_pct: Number(form.discount_pct),
    category_ids: form.category_ids,
    league_ids: form.league_ids,
    team_ids: form.team_ids,
    max_uses: form.max_uses ? Number(form.max_uses) : null,
    expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
    active: form.active,
});

/** Por qué un cupón encendido ya no sirve. */
export function whyEnded({ expires_at, max_uses, used_count }: DiscountCode) {
    if (expires_at && new Date(expires_at) < new Date()) return 'Vencido';
    if (max_uses && used_count >= max_uses) return 'Agotado';
    return null;
}

const SCOPES = [
    { key: 'category_ids', one: 'categoría', many: 'categorías' },
    { key: 'league_ids', one: 'liga', many: 'ligas' },
    { key: 'team_ids', one: 'equipo', many: 'equipos' },
] as const;

/** A qué se aplica: «Toda la tienda» o «2 ligas y 1 equipo». */
export function scopeText(discount: DiscountCode) {
    const parts = SCOPES.flatMap(({ key, one, many }) => {
        const count = discount[key]?.length ?? 0;
        return count ? [`${count} ${count === 1 ? one : many}`] : [];
    });
    return parts.length ? parts.join(' y ') : 'Toda la tienda';
}
