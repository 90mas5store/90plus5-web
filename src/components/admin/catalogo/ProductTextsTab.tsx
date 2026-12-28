'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Loader2, Save } from 'lucide-react';
import useToastMessage from '@/hooks/useToastMessage';
import type { ProductDetailsSettings } from '@/lib/config/productDetails';
import { COLOR_PRESETS, MAX_COLOR_NAME } from '@/lib/config/colors';
import { MAX_DESCRIPTION, MAX_NAME, MAX_TEXTS_PER_SAVE } from '@/lib/config/productTexts';
import { findForbiddenClaim, suggestProductName } from '@/lib/products/kitNames';
import ProductDetailsForm from './ProductDetailsForm';
import { CARD, INPUT, PRIMARY, SECONDARY } from '@/components/admin/surfaces';

interface ProductText {
    id: string;
    slug: string | null;
    name: string;
    description: string;
    color: string;
    season: string | null;
    image: string | null;
    owner: string;
    isShoe: boolean;
}
type Draft = Pick<ProductText, 'name' | 'description' | 'color'>;
type Filter = 'missing' | 'color' | 'names' | 'all';

const PAGE = 15;

const FILTERS: { id: Filter; label: string; matches: (p: ProductText) => boolean }[] = [
    { id: 'missing', label: 'Sin descripción', matches: (p) => !p.description.trim() },
    { id: 'color', label: 'Sin color', matches: (p) => !p.color.trim() },
    { id: 'names', label: 'Nombre por revisar', matches: (p) => suggestProductName(p.name, p) !== null },
    { id: 'all', label: 'Todos', matches: () => true },
];

/** Nombres y descripciones en bloque, empezando por los productos que más se venden y se ven. */
export default function ProductTextsTab() {
    const toast = useToastMessage();
    const [details, setDetails] = useState<ProductDetailsSettings | null>(null);
    const [products, setProducts] = useState<ProductText[]>([]);
    const [drafts, setDrafts] = useState<Record<string, Draft>>({});
    const [filter, setFilter] = useState<Filter>('missing');
    const [visible, setVisible] = useState(PAGE);
    const [loadError, setLoadError] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetch('/api/admin/catalog/texts')
            .then(async (res) => {
                if (!res.ok) throw new Error();
                const data = (await res.json()) as { details: ProductDetailsSettings; products: ProductText[] };
                setProducts(data.products);
                setDetails(data.details);
            })
            .catch(() => setLoadError(true));
    }, []);

    const current = (product: ProductText): Draft => drafts[product.id] ?? product;
    const changed = products.filter((p) => {
        const draft = drafts[p.id];
        return (
            draft &&
            (draft.name.trim() !== p.name ||
                draft.description.trim() !== p.description.trim() ||
                draft.color.trim() !== p.color.trim())
        );
    });
    const identity = (p: ProductText) => `${p.owner}|${current(p).name.trim()}|${p.season ?? ''}`.toLowerCase();
    const repeated = new Map<string, number>();
    for (const p of products) repeated.set(identity(p), (repeated.get(identity(p)) ?? 0) + 1);

    const counts = useMemo(
        () => Object.fromEntries(FILTERS.map(({ id, matches }) => [id, products.filter(matches).length])),
        [products]
    );

    if (loadError) {
        return (
            <p className="py-10 text-center text-sm text-neutral-400">
                No se pudieron cargar los textos. Recargá la página para intentarlo de nuevo.
            </p>
        );
    }
    if (!details) return <Loader2 className="w-6 h-6 mx-auto my-10 animate-spin text-neutral-400" aria-label="Cargando" />;

    const shown = products.filter(FILTERS.find(({ id }) => id === filter)!.matches);
    const edit = (product: ProductText, patch: Partial<Draft>) =>
        setDrafts((prev) => {
            const { name, description, color } = prev[product.id] ?? product;
            return { ...prev, [product.id]: { name, description, color, ...patch } };
        });

    const batch = changed.slice(0, MAX_TEXTS_PER_SAVE);
    const hasEmptyName = batch.some((p) => !current(p).name.trim());

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await fetch('/api/admin/catalog/texts', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ products: batch.map((p) => ({ id: p.id, ...current(p) })) }),
            });
            const data = (await res.json()) as { saved?: string[]; error?: string };
            const saved = new Set(data.saved ?? []);
            if (saved.size === 0) throw new Error(data.error);

            setProducts((prev) =>
                prev.map((p) =>
                    saved.has(p.id)
                        ? {
                              ...p,
                              name: current(p).name.trim(),
                              description: current(p).description.trim(),
                              color: current(p).color.trim(),
                          }
                        : p
                )
            );
            setDrafts((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !saved.has(id))));
            if (saved.size < batch.length) {
                toast.error(`Se guardaron ${saved.size} de ${batch.length}. Los demás siguen aquí para intentarlo de nuevo.`);
            } else {
                toast.success(saved.size === 1 ? '1 producto guardado' : `${saved.size} productos guardados`);
            }
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudieron guardar los productos');
        } finally {
            setSaving(false);
        }
    };

    const saveButton = (
        <button type="button" onClick={handleSave} disabled={saving || batch.length === 0 || hasEmptyName} className={PRIMARY}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {batch.length > 0 ? `Guardar ${batch.length}` : 'Guardar'}
        </button>
    );

    return (
        <div className="space-y-4 sm:space-y-6">
            <ProductDetailsForm initial={details} />

            <section className={CARD}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06] mb-4">
                    <div>
                        <h2 className="text-base font-extrabold text-white">Nombre, color y descripción de cada producto</h2>
                        <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                            Primero salen los que más se venden y se ven. El color hace que aparezcan al buscar «camisa
                            negra»; si tiene dos, escribí «Blanco / Rojo». Cambiar el nombre no cambia su enlace.
                        </p>
                    </div>
                    {saveButton}
                </div>

                <div className="inline-flex max-w-full items-center gap-1 bg-white/[0.04] p-1 rounded-xl sm:rounded-2xl border border-white/[0.06] overflow-x-auto">
                    {FILTERS.map(({ id, label }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={filter === id}
                            onClick={() => {
                                setFilter(id);
                                setVisible(PAGE);
                            }}
                            className={`whitespace-nowrap text-xs px-3 py-1.5 rounded-lg sm:rounded-xl transition-all ${
                                filter === id
                                    ? 'bg-white text-black font-extrabold active:scale-[0.98]'
                                    : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                            }`}
                        >
                            {label} · {counts[id]}
                        </button>
                    ))}
                </div>

                <datalist id="product-colors">
                    {COLOR_PRESETS.map(({ name }) => (
                        <option key={name} value={name} />
                    ))}
                </datalist>

                {shown.length === 0 ? (
                    <p className="py-10 text-center text-sm text-neutral-400">No queda ninguno por revisar.</p>
                ) : (
                    <ul className="mt-2 divide-y divide-white/[0.06]">
                        {shown.slice(0, visible).map((product) => {
                            const draft = current(product);
                            const suggestion = suggestProductName(draft.name, product);
                            const claim = findForbiddenClaim(`${draft.name} ${draft.description}`);
                            const isRepeated = (repeated.get(identity(product)) ?? 0) > 1;
                            const label = `${product.owner} ${product.name}`.trim();
                            return (
                                <li key={product.id} className="flex gap-3 sm:gap-4 py-4">
                                    <div className="relative w-14 h-16 sm:w-16 sm:h-20 shrink-0 rounded-xl overflow-hidden bg-white/[0.04]">
                                        {product.image && <Image src={product.image} alt="" fill sizes="64px" className="object-cover" />}
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <p className="text-xs text-neutral-400">
                                            {[product.owner, product.season].filter(Boolean).join(' · ')}
                                            {product.slug && (
                                                <>
                                                    {' · '}
                                                    <a href={`/producto/${product.slug}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
                                                        Ver ficha
                                                    </a>
                                                </>
                                            )}
                                        </p>
                                        <div className="flex flex-col sm:flex-row gap-2">
                                            <input
                                                aria-label={`Nombre de ${label}`}
                                                maxLength={MAX_NAME}
                                                value={draft.name}
                                                onChange={(e) => edit(product, { name: e.target.value })}
                                                className={INPUT}
                                            />
                                            {suggestion && (
                                                <button type="button" onClick={() => edit(product, { name: suggestion })} className={`${SECONDARY} sm:shrink-0 sm:max-w-[50%]`}>
                                                    Usar «{suggestion}»
                                                </button>
                                            )}
                                        </div>
                                        <input
                                            aria-label={`Color de ${label}`}
                                            list="product-colors"
                                            maxLength={MAX_COLOR_NAME}
                                            placeholder="Color principal"
                                            value={draft.color}
                                            onChange={(e) => edit(product, { color: e.target.value })}
                                            className={`${INPUT} sm:max-w-xs`}
                                        />
                                        <textarea
                                            aria-label={`Descripción de ${label}`}
                                            rows={3}
                                            maxLength={MAX_DESCRIPTION}
                                            placeholder="¿Qué la hace distinta?"
                                            value={draft.description}
                                            onChange={(e) => edit(product, { description: e.target.value })}
                                            className={INPUT}
                                        />
                                        {isRepeated && (
                                            <p className="text-xs text-amber-400">Hay otro producto del mismo equipo y temporada con este nombre.</p>
                                        )}
                                        {claim && (
                                            <p className="text-xs text-amber-400">Revisá «{claim}»: la tienda no debe afirmar eso de sus prendas.</p>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="mt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                    {visible < shown.length ? (
                        <button type="button" onClick={() => setVisible(visible + PAGE)} className={SECONDARY}>
                            Ver {Math.min(PAGE, shown.length - visible)} más
                        </button>
                    ) : (
                        <span />
                    )}
                    {saveButton}
                </div>
            </section>
        </div>
    );
}
