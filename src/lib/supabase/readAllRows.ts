const PAGE = 1000;
const PARALLEL = 6;

type Page = PromiseLike<{ data: unknown[] | null; error: { message: string; code?: string } | null }>;

/**
 * La base entrega como máximo 1000 filas por consulta: se piden por páginas hasta terminar.
 * La consulta debe llevar un orden único (ej. fecha e id) para no repetir ni saltar filas.
 * `max` corta la lectura si hay demasiadas.
 */
export async function readAllRows<T>(page: (from: number, to: number) => Page, max = Infinity): Promise<T[]> {
    const rows: T[] = [];
    for (let start = 0; ; start += PAGE * PARALLEL) {
        const pages = await Promise.all(
            Array.from({ length: PARALLEL }, (_, i) => page(start + i * PAGE, start + (i + 1) * PAGE - 1))
        );
        for (const { data, error } of pages) {
            if (error) throw Object.assign(new Error(error.message), { code: error.code });
            rows.push(...((data ?? []) as T[]));
        }
        if ((pages[PARALLEL - 1].data ?? []).length < PAGE || rows.length >= max) return rows.slice(0, max);
    }
}
