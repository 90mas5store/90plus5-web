'use client';

import { useState, useEffect, useRef } from 'react';
import { useCart } from '@/context/CartContext';
import useToastMessage from '@/hooks/useToastMessage';
import { CustomizerProduct } from '@/types/productCustomizer';
import { trackMetaAddToCart } from '@/lib/analytics/metaPixel';
import { useProductDorsal } from '@/hooks/product-customizer/useProductDorsal';
import { useProductOptions } from '@/hooks/product-customizer/useProductOptions';
import { useProductShare } from '@/hooks/product-customizer/useProductShare';
import { convertShoeSizeLabel, isShoeProduct } from '@/lib/utils/shoeSizes';

interface UseProductCustomizerProps {
    product: CustomizerProduct;
}

export function useProductCustomizer({ product }: UseProductCustomizerProps) {
    const { addItem, openCart } = useCart();
    const toast = useToastMessage();
    const [isAdding, setIsAdding] = useState(false);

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
        opciones,
        loading,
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
            const hasMultipleVersions =
                (opciones?.versiones?.length || 0) > 1 ||
                (opciones?.versiones?.length === 1 &&
                    opciones.versiones[0].label !== 'Estandar' &&
                    opciones.versiones[0].label !== 'Estándar');
            toast.warning(
                hasMultipleVersions && !versionSeleccionada
                    ? 'Por favor, selecciona versión y talla'
                    : 'Por favor, elegí tu talla'
            );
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

            const shoeConv = isShoe
                ? convertShoeSizeLabel(tallaSeleccionada.label, 'US', product.gender, product.brands?.name)
                : null;
            const toastSizeLabel =
                shoeConv && shoeConv.isShoeNumeric
                    ? `${shoeConv.usLabel} US (${shoeConv.euLabel} EU)`
                    : tallaSeleccionada.label;
            const customization = dorsalNombre
                ? `${dorsalNumero} · ${dorsalNombre}`
                : colorLabel || null;
            toast.cartSuccess(`${producto.equipo} ${producto.modelo}`, toastSizeLabel, customization);

            // 🎯 Meta Pixel: AddToCart event
            trackMetaAddToCart({
                id: producto.id,
                name: `${producto.equipo} — ${producto.modelo}`,
                price: precioConRecargo,
                currency: 'HNL',
            });

            setIsAdding(false);
            openCart();
        }, 600);
    };

    return {
        producto,
        opciones,
        loading,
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
