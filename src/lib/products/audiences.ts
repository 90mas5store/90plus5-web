/** A quién va dirigido un producto (`products.gender`), como se elige en el admin. */
export const PRODUCT_AUDIENCES = [
    { value: '', label: 'Unisex' },
    { value: 'man', label: 'Hombre' },
    { value: 'woman', label: 'Mujer' },
    { value: 'kid', label: 'Niños' },
] as const;

export const audienceLabel = (gender?: string | null) => PRODUCT_AUDIENCES.find(({ value }) => value === (gender ?? ''))?.label;
