'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Plus, Loader2, PackagePlus, Sparkles } from 'lucide-react';
import {
    searchQuickSaleCatalogAction,
    type QuickSaleCatalogProduct,
    type QuickSaleCatalogVariant,
} from '@/app/admin/quick-sale-actions';
import type { QuickSaleDraftItem } from './types';

interface QuickSaleItemAdderProps {
    onAddItem: (item: QuickSaleDraftItem) => void;
}

function makeUid() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function QuickSaleItemAdder({ onAddItem }: QuickSaleItemAdderProps) {
    const [mode, setMode] = useState<'catalog' | 'custom'>('catalog');

    // Catálogo
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<QuickSaleCatalogProduct[]>([]);
    const [searching, setSearching] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<QuickSaleCatalogProduct | null>(null);
    const [selectedVariantId, setSelectedVariantId] = useState<string>('');
    const [selectedSizeId, setSelectedSizeId] = useState<string>('');
    const [catalogPrice, setCatalogPrice] = useState<string>('');
    const [catalogCost, setCatalogCost] = useState<string>('');
    const [catalogQty, setCatalogQty] = useState<number>(1);
    const searchTokenRef = useRef(0);

    // Artículo libre
    const [customLabel, setCustomLabel] = useState('');
    const [customPrice, setCustomPrice] = useState('');
    const [customCost, setCustomCost] = useState('');
    const [customQty, setCustomQty] = useState<number>(1);

    useEffect(() => {
        if (mode !== 'catalog') return;
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults([]);
            setSearching(false);
            return;
        }

        const token = ++searchTokenRef.current;
        setSearching(true);
        const timer = setTimeout(async () => {
            const res = await searchQuickSaleCatalogAction(trimmed);
            if (token !== searchTokenRef.current) return;
            setResults(res.success ? res.products : []);
            setSearching(false);
        }, 250);

        return () => clearTimeout(timer);
    }, [query, mode]);

    const applyVariantDefaults = (variant: QuickSaleCatalogVariant | undefined, sizeId?: string) => {
        if (!variant) {
            setSelectedVariantId('');
            setSelectedSizeId('');
            setCatalogPrice('');
            setCatalogCost('');
            return;
        }
        setSelectedVariantId(variant.id);
        const nextSize = sizeId
            ? variant.sizes.find((s) => s.id === sizeId)
            : variant.sizes[0];
        setSelectedSizeId(nextSize?.id || '');
        const priceWithSize = variant.price + (nextSize?.additionalCost || 0);
        setCatalogPrice(priceWithSize > 0 ? String(priceWithSize) : '');
        setCatalogCost(variant.cost != null ? String(variant.cost) : '');
    };

    const handleSelectProduct = (product: QuickSaleCatalogProduct) => {
        setSelectedProduct(product);
        setCatalogQty(1);
        applyVariantDefaults(product.variants[0]);
    };

    const activeVariant = selectedProduct?.variants.find((v) => v.id === selectedVariantId);
    const activeSize = activeVariant?.sizes.find((s) => s.id === selectedSizeId);

    const handleAddCatalogItem = () => {
        if (!selectedProduct) return;
        const parsedPrice = Math.max(0, parseFloat(catalogPrice) || 0);
        const parsedCost = catalogCost.trim() === '' ? null : Math.max(0, parseFloat(catalogCost) || 0);
        const baseName = selectedProduct.teamName
            ? `${selectedProduct.teamName} — ${selectedProduct.name}`
            : selectedProduct.name;
        const suffix = [activeVariant?.version, activeSize ? `Talla ${activeSize.label}` : null]
            .filter(Boolean)
            .join(' · ');

        onAddItem({
            uid: makeUid(),
            source: 'catalog',
            productId: selectedProduct.id,
            variantId: activeVariant?.id ?? null,
            sizeId: activeSize?.id ?? null,
            label: suffix ? `${baseName} (${suffix})` : baseName,
            versionLabel: activeVariant?.version ?? null,
            sizeLabel: activeSize?.label ?? null,
            imageUrl: selectedProduct.imageUrl,
            quantity: Math.max(1, catalogQty),
            unitPrice: parsedPrice,
            unitCost: parsedCost,
        });

        setSelectedProduct(null);
        setQuery('');
        setResults([]);
    };

    const handleAddCustomItem = () => {
        const cleanLabel = customLabel.trim();
        if (!cleanLabel) return;
        const parsedPrice = Math.max(0, parseFloat(customPrice) || 0);
        const parsedCost = customCost.trim() === '' ? null : Math.max(0, parseFloat(customCost) || 0);

        onAddItem({
            uid: makeUid(),
            source: 'custom',
            productId: null,
            variantId: null,
            sizeId: null,
            label: cleanLabel,
            quantity: Math.max(1, customQty),
            unitPrice: parsedPrice,
            unitCost: parsedCost,
        });

        setCustomLabel('');
        setCustomPrice('');
        setCustomCost('');
        setCustomQty(1);
    };

    return (
        <div className="space-y-3">
            {/* Switch segmentado Catálogo vs Artículo libre */}
            <div className="grid grid-cols-2 gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                <button
                    type="button"
                    onClick={() => setMode('catalog')}
                    className={`py-2 px-3 rounded-lg text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 ${
                        mode === 'catalog'
                            ? 'bg-white text-black font-extrabold shadow-xs'
                            : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                    }`}
                >
                    <Search className="w-3.5 h-3.5" />
                    Buscar en catálogo
                </button>
                <button
                    type="button"
                    onClick={() => {
                        setMode('custom');
                        setSelectedProduct(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 ${
                        mode === 'custom'
                            ? 'bg-white text-black font-extrabold shadow-xs'
                            : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                    }`}
                >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Artículo libre
                </button>
            </div>

            {mode === 'catalog' ? (
                <div className="space-y-2.5">
                    {!selectedProduct ? (
                        <>
                            <div className="relative">
                                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Busca por equipo o prenda (ej. Real Madrid, Olimpia)..."
                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                />
                                {searching && (
                                    <Loader2 className="w-4 h-4 text-neutral-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                                )}
                            </div>

                            {query.trim().length >= 2 && !searching && results.length === 0 && (
                                <div className="flex items-center justify-between gap-2 text-xs text-neutral-400 px-1 py-1">
                                    <span>No aparece en catálogo.</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCustomLabel(query.trim());
                                            setMode('custom');
                                        }}
                                        className="font-bold text-white hover:text-primary transition-colors"
                                    >
                                        Agregar como artículo libre →
                                    </button>
                                </div>
                            )}

                            {results.length > 0 && (
                                <div className="divide-y divide-white/[0.06] max-h-52 overflow-y-auto rounded-xl border border-white/[0.08] bg-black/50">
                                    {results.map((product) => {
                                        const minPrice = product.variants[0]?.price ?? 0;
                                        return (
                                            <button
                                                key={product.id}
                                                type="button"
                                                onClick={() => handleSelectProduct(product)}
                                                className="w-full flex items-center gap-3 p-2.5 text-left hover:bg-white/[0.05] active:bg-white/[0.08] transition-colors"
                                            >
                                                <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] overflow-hidden shrink-0">
                                                    {product.imageUrl ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            src={product.imageUrl}
                                                            alt=""
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-[10px] text-neutral-600">
                                                            —
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold text-white truncate">
                                                        {product.teamName ? `${product.teamName} — ${product.name}` : product.name}
                                                    </p>
                                                    <p className="text-[11px] text-neutral-400 truncate">
                                                        {product.variants.map((v) => v.version).join(' · ') || 'Sin variantes'}
                                                    </p>
                                                </div>
                                                {minPrice > 0 && (
                                                    <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                                                        L {minPrice.toLocaleString('es-HN')}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.1] space-y-3">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-white truncate">
                                        {selectedProduct.teamName
                                            ? `${selectedProduct.teamName} — ${selectedProduct.name}`
                                            : selectedProduct.name}
                                    </p>
                                    <p className="text-[11px] text-neutral-400">
                                        Elige versión, talla y confirma precio y costo del proveedor
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedProduct(null)}
                                    className="text-[11px] font-semibold text-neutral-400 hover:text-white shrink-0"
                                >
                                    Cambiar
                                </button>
                            </div>

                            {/* Variantes */}
                            {selectedProduct.variants.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedProduct.variants.map((v) => {
                                        const active = v.id === selectedVariantId;
                                        return (
                                            <button
                                                key={v.id}
                                                type="button"
                                                onClick={() => applyVariantDefaults(v)}
                                                className={`px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                                                    active
                                                        ? 'bg-white text-black font-extrabold'
                                                        : 'bg-white/[0.06] text-neutral-300 hover:text-white font-semibold'
                                                }`}
                                            >
                                                {v.version} · L {v.price.toLocaleString('es-HN')}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Tallas */}
                            {activeVariant && activeVariant.sizes.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {activeVariant.sizes.map((s) => {
                                        const active = s.id === selectedSizeId;
                                        return (
                                            <button
                                                key={s.id}
                                                type="button"
                                                onClick={() => applyVariantDefaults(activeVariant, s.id)}
                                                className={`min-w-[2.25rem] px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
                                                    active
                                                        ? 'bg-white text-black font-extrabold'
                                                        : 'bg-white/[0.06] text-neutral-300 hover:text-white font-semibold'
                                                }`}
                                            >
                                                {s.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Precio venta, Costo proveedor, Cantidad */}
                            <div className="grid grid-cols-3 gap-2">
                                <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                        Venta (L)
                                    </label>
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0"
                                        value={catalogPrice}
                                        onChange={(e) => setCatalogPrice(e.target.value)}
                                        placeholder="0"
                                        className="w-full bg-black/50 border border-white/[0.08] rounded-xl px-2.5 py-2 text-sm font-mono font-bold text-white outline-none focus:border-white/30"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                        Costo prov. (L)
                                    </label>
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0"
                                        value={catalogCost}
                                        onChange={(e) => setCatalogCost(e.target.value)}
                                        placeholder="Opcional"
                                        className="w-full bg-black/50 border border-white/[0.08] rounded-xl px-2.5 py-2 text-sm font-mono text-white placeholder:text-neutral-600 outline-none focus:border-white/30"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                        Cant.
                                    </label>
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min="1"
                                        max="99"
                                        value={catalogQty}
                                        onChange={(e) => setCatalogQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                        className="w-full bg-black/50 border border-white/[0.08] rounded-xl px-2.5 py-2 text-sm font-mono font-bold text-white outline-none focus:border-white/30"
                                    />
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleAddCatalogItem}
                                className="w-full py-2.5 px-3 rounded-xl bg-white/[0.1] hover:bg-white/[0.16] active:scale-[0.98] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Agregar a la venta
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                <div className="space-y-2.5">
                    <input
                        type="text"
                        value={customLabel}
                        onChange={(e) => setCustomLabel(e.target.value)}
                        placeholder="Ej. Camiseta Barcelona Local · Player · Talla L"
                        maxLength={160}
                        className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                    />
                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                Venta (L)
                            </label>
                            <input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0"
                                value={customPrice}
                                onChange={(e) => setCustomPrice(e.target.value)}
                                placeholder="850"
                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-2.5 py-2 text-sm font-mono font-bold text-white placeholder:text-neutral-600 outline-none focus:border-white/30"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                Costo prov. (L)
                            </label>
                            <input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0"
                                value={customCost}
                                onChange={(e) => setCustomCost(e.target.value)}
                                placeholder="500"
                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-2.5 py-2 text-sm font-mono text-white placeholder:text-neutral-600 outline-none focus:border-white/30"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                Cant.
                            </label>
                            <input
                                type="number"
                                inputMode="numeric"
                                min="1"
                                max="99"
                                value={customQty}
                                onChange={(e) => setCustomQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-2.5 py-2 text-sm font-mono font-bold text-white outline-none focus:border-white/30"
                            />
                        </div>
                    </div>
                    <button
                        type="button"
                        disabled={!customLabel.trim()}
                        onClick={handleAddCustomItem}
                        className="w-full py-2.5 px-3 rounded-xl bg-white/[0.1] hover:bg-white/[0.16] active:scale-[0.98] disabled:opacity-40 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        Agregar artículo libre
                    </button>
                </div>
            )}
        </div>
    );
}
