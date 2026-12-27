'use client';

import { useState, useEffect, useMemo } from 'react';
import {
    CustomizerProduct,
    ProductOptionsState,
    SelectedOption,
} from '@/types/productCustomizer';

export function mapCustomizerProduct(p: CustomizerProduct) {
    return {
        ...p,
        modelo: p.name,
        equipo: p.teams?.name || p.brands?.name || 'Sin equipo',
        liga: p.categories?.name || 'Catálogo',
        imagen: p.image_url,
        logoEquipo: p.teams?.logo_url || p.brands?.logo_url || undefined,
        precio: p.product_variants?.find((v) => v.active)?.price || 0,
        descripcion: p.description,
        season: p.season || null,
    };
}

interface UseProductOptionsProps {
    product: CustomizerProduct;
    /** Vienen del servidor: la ficha se pinta completa desde el primer HTML. */
    opciones: ProductOptionsState;
    onDorsalParamsFound?: (
        paramD: string | null,
        paramJ: string | null,
        paramCN: string | null,
        paramCNO: string | null,
        dorsales: { id: string; jugador: string; numero: string }[]
    ) => void;
}

export function useProductOptions({ product, opciones, onDorsalParamsFound }: UseProductOptionsProps) {
    const producto = useMemo(() => mapCustomizerProduct(product), [product]);
    const { preciosPorVersion, originalesPorVersion, variantSizesMap } = opciones;

    const firstVersion = opciones.versiones?.[0] ?? null;
    const [precioActual, setPrecioActual] = useState(
        () => (firstVersion && preciosPorVersion[firstVersion.label]) || producto.precio
    );
    const [precioOriginalActual, setPrecioOriginalActual] = useState<{
        price: number;
        active: boolean;
    } | null>(() => (firstVersion && originalesPorVersion[firstVersion.label]) || null);
    const [versionSeleccionada, setVersionSeleccionada] = useState<SelectedOption | null>(firstVersion);
    const [tallaSeleccionada, setTallaSeleccionada] = useState<SelectedOption | null>(null);
    const [parcheSeleccionado, setParcheSeleccionado] = useState<SelectedOption | null>(null);
    const [showSizeRecommender, setShowSizeRecommender] = useState(false);

    const precioConRecargo = precioActual + (tallaSeleccionada?.additional_cost || 0);

    // Enlaces compartidos: la configuración viene en la URL (solo se conoce en el navegador)
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        const version = opciones.versiones?.find((v) => v.label === params.get('v'));
        if (version) {
            setVersionSeleccionada(version);
            setPrecioActual(preciosPorVersion[version.label] ?? 0);
            setPrecioOriginalActual(originalesPorVersion[version.label] ?? null);
        }

        const talla = opciones.tallas?.find((t) => t.label === params.get('t'));
        if (talla) setTallaSeleccionada(talla);

        const parche = opciones.parches?.find((p) => p.label === params.get('p'));
        if (parche) setParcheSeleccionado(parche);

        onDorsalParamsFound?.(
            params.get('d'),
            params.get('ji'),
            params.get('cn'),
            params.get('cno'),
            opciones.dorsales
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [product.id]);

    // Limpieza de talla si no está disponible para la nueva versión
    useEffect(() => {
        if (versionSeleccionada && tallaSeleccionada && variantSizesMap) {
            const availableSizes = variantSizesMap[versionSeleccionada.id] || [];
            if (!availableSizes.includes(tallaSeleccionada.id)) {
                const id = setTimeout(() => setTallaSeleccionada(null), 0);
                return () => clearTimeout(id);
            }
        }
    }, [versionSeleccionada, tallaSeleccionada, variantSizesMap]);

    return {
        producto,
        precioActual,
        setPrecioActual,
        precioOriginalActual,
        setPrecioOriginalActual,
        versionSeleccionada,
        setVersionSeleccionada,
        tallaSeleccionada,
        setTallaSeleccionada,
        parcheSeleccionado,
        setParcheSeleccionado,
        showSizeRecommender,
        setShowSizeRecommender,
        precioConRecargo,
    };
}
