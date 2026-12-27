'use client';

import { useState, useEffect, useRef } from 'react';
import { focusSizeSelector } from '@/components/product/options/sizeSelectorAnchor';
import { useCart } from '@/context/CartContext';
import useToastMessage from '@/hooks/useToastMessage';
import { CustomizerProduct, ProductOptionsState } from '@/types/productCustomizer';
import { trackMetaAddToCart } from '@/lib/analytics/metaPixel';
import { useProductDorsal } from '@/hooks/product-customizer/useProductDorsal';
import { useProductOptions } from '@/hooks/product-customizer/useProductOptions';
import { useProductShare } from '@/hooks/product-customizer/useProductShare';
import { isShoeProduct } from '@/lib/utils/shoeSizes';

/** Lo justo para ver la respuesta del botón; el carrito abierto es la confirmación. */
const ADD_FEEDBACK_MS = 200;

interface UseProductCustomizerProps {
    product: CustomizerProduct;
    opciones: ProductOptionsState;
}

export function useProductCustomizer({ product, opciones }: UseProductCustomizerProps) {
    const { addItem, openCart } = useCart();
    const toast = useToastMessage();
    const [isAdding, setIsAdding] = useState(false);
    // Se intentó agregar sin talla: el selector lo explica junto a las opciones
    const [sizeRequested, setSizeRequested] = useState(false);

    // 1️⃣ Gestión de dorsal y personalización
    const {
        quiereDorsal,
        setQuiereDorsal,
        modoDorsal,
        setModoDorsal,
        jugadorSeleccionado,
        setJugadorSeleccionado,
        numeroPersonalizado,
        setNumeroPersonalizado,
        nombrePersonalizado,
        setNombrePersonalizado,
        initDorsalFromParams,
        getDorsalDetails,
    } = useProductDorsal();

    // 2️⃣ Gestión de opciones, variantes, precios y restricciones de talla
    const {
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
    } = useProductOptions({
        product,
        opciones,
        onDorsalParamsFound: (paramD, paramJ, paramCN, paramCNO, dorsales) => {
            initDorsalFromParams(paramD, paramJ, paramCN, paramCNO, dorsales);
        },
    });

    // 3️⃣ Mecánicas de compartir (WhatsApp, menú de compartir)
    const {
        shareCount,
        getShareData,
        trackShare,
        handleShareWhatsApp,
    } = useProductShare({
        producto,
        versionSeleccionada,
        tallaSeleccionada,
        parcheSeleccionado,
        quiereDorsal,
        modoDorsal,
        jugadorSeleccionado,
        numeroPersonalizado,
        nombrePersonalizado,
        precioConRecargo,
    });

    // 📊 Analytics de vista de producto (una única vez por producto, sin re-disparar al cambiar entre Fan y Player)
    const trackedSlugRef = useRef<string | null>(null);

    useEffect(() => {
        if (!producto.slug || trackedSlugRef.current === producto.slug) return;
        if (
            typeof window !== 'undefined' &&
            (window as unknown as { trackEvent?: (type: string, data: Record<string, unknown>) => void }).trackEvent
        ) {
            trackedSlugRef.current = producto.slug;
            (window as unknown as { trackEvent: (type: string, data: Record<string, unknown>) => void }).trackEvent(
                'product_view',
                {
                    slug: producto.slug,
                    productName: producto.modelo || product.name,
                    teamName: producto.equipo || null,
                    season: product.season || null,
                    imageUrl: producto.imagen || null,
                    price: producto.precio || 0,
                }
            );
        }
    }, [producto.slug, producto.modelo, producto.equipo, producto.imagen, product.name, product.season, producto.precio]);

    // 🛒 Añadir al carrito
    const handleAddToCart = () => {
        if (!versionSeleccionada || !tallaSeleccionada) {
            setSizeRequested(true);
            // Sin selector en pantalla no hay a dónde llevar al cliente: se lo decimos
            if (!focusSizeSelector()) toast.warning('No hay tallas disponibles de este producto');
            return;
        }

        const { dorsalNumero, dorsalNombre, playerId } = getDorsalDetails();
        const isShoe = isShoeProduct({
            categoryName: product.categories?.name,
            categorySlug: product.categories?.slug,
            productName: product.name,
            availableSizes: (opciones?.tallas || []).map((t) => t.label),
        });
        const colorLabel = product.color_name || producto.color_name || undefined;

        setIsAdding(true);

        setTimeout(() => {
            addItem({
                id: producto.id,
                modelo: producto.modelo,
                equipo: producto.equipo,
                liga: producto.liga || '',
                tipo: isShoe ? 'calzado' : undefined,
                color: colorLabel,
                version: versionSeleccionada.label,
                talla: tallaSeleccionada.label,
                parche: parcheSeleccionado?.label || null,
                variant_id: versionSeleccionada.id,
                size_id: tallaSeleccionada.id,
                patch_id: parcheSeleccionado?.id || null,
                player_id: playerId,
                dorsalNumero,
                dorsalNombre,
                imagen: producto.imagen,
                precio: precioConRecargo,
                cantidad: 1,
            });

            // 🎯 Meta Pixel: AddToCart event
            trackMetaAddToCart({
                id: producto.id,
                name: `${producto.equipo} — ${producto.modelo}`,
                price: precioConRecargo,
                currency: 'HNL',
            });

            setIsAdding(false);
            openCart();
        }, ADD_FEEDBACK_MS);
    };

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
        sizeMissing: sizeRequested && !tallaSeleccionada,
        parcheSeleccionado,
        setParcheSeleccionado,
        showSizeRecommender,
        setShowSizeRecommender,
        precioConRecargo,
        quiereDorsal,
        setQuiereDorsal,
        modoDorsal,
        setModoDorsal,
        jugadorSeleccionado,
        setJugadorSeleccionado,
        numeroPersonalizado,
        setNumeroPersonalizado,
        nombrePersonalizado,
        setNombrePersonalizado,
        isAdding,
        shareCount,
        handleAddToCart,
        getShareData,
        trackShare,
        handleShareWhatsApp,
    };
}
