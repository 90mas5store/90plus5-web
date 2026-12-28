'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import ProductColorwaySelector from '@/components/product/options/ProductColorwaySelector';
import ProductVersionSelector from '@/components/product/options/ProductVersionSelector';
import ProductSizeSelector from '@/components/product/options/ProductSizeSelector';
import ProductDorsalSection from '@/components/product/options/ProductDorsalSection';
import useToastMessage from '@/hooks/useToastMessage';
import {
    CustomizerProduct,
    ProductOptionsState,
    SelectedOption,
} from '@/types/productCustomizer';
import { convertShoeSizeLabel, isShoeProduct } from '@/lib/utils/shoeSizes';
import { useShoeUnitPreference } from '@/hooks/useShoeUnitPreference';

// Se descarga al abrirlo: la mayoría elige talla sin usarlo
const SizeRecommenderModal = dynamic(() => import('@/components/product/SizeRecommenderModal'), { ssr: false });

interface ProductCustomizerOptionsProps {
    producto: CustomizerProduct;
    productRaw: CustomizerProduct;
    opciones: ProductOptionsState;
    versionSeleccionada: SelectedOption | null;
    setVersionSeleccionada: (v: SelectedOption) => void;
    setPrecioActual: (p: number) => void;
    setPrecioOriginalActual: (val: { price: number; active: boolean } | null) => void;
    tallaSeleccionada: SelectedOption | null;
    setTallaSeleccionada: (t: SelectedOption | null) => void;
    sizeMissing: boolean;
    showSizeRecommender: boolean;
    setShowSizeRecommender: (val: boolean) => void;
    parcheSeleccionado: SelectedOption | null;
    setParcheSeleccionado: (p: SelectedOption | null) => void;
    quiereDorsal: boolean;
    setQuiereDorsal: (val: boolean) => void;
    modoDorsal: string;
    setModoDorsal: (val: string) => void;
    jugadorSeleccionado: { id: string; numero: string; nombre: string } | null;
    setJugadorSeleccionado: (j: { id: string; numero: string; nombre: string } | null) => void;
    numeroPersonalizado: string;
    setNumeroPersonalizado: (val: string) => void;
    nombrePersonalizado: string;
    setNombrePersonalizado: (val: string) => void;
}

export default function ProductCustomizerOptions({
    producto,
    productRaw,
    opciones,
    versionSeleccionada,
    setVersionSeleccionada,
    setPrecioActual,
    setPrecioOriginalActual,
    tallaSeleccionada,
    setTallaSeleccionada,
    sizeMissing,
    showSizeRecommender,
    setShowSizeRecommender,
    parcheSeleccionado,
    setParcheSeleccionado,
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
}: ProductCustomizerOptionsProps) {
    const toast = useToastMessage();
    // Unidad de calzado (US/EU) compartida con el filtro del catálogo
    const [shoeUnit, handleShoeUnitChange] = useShoeUnitPreference();

    const allTallas = opciones?.tallas;
    const variantSizesMap = opciones?.variantSizesMap;
    const visibleTallas = useMemo(() => {
        return (allTallas || []).filter((t) => {
            if (!versionSeleccionada || !variantSizesMap) return true;
            const allowedSizes = variantSizesMap[versionSeleccionada.id];
            return allowedSizes ? allowedSizes.includes(t.id) : true;
        });
    }, [allTallas, variantSizesMap, versionSeleccionada]);

    const isShoe = useMemo(() => {
        return isShoeProduct({
            categoryName: productRaw.categories?.name || producto.liga,
            categorySlug: productRaw.categories?.slug,
            productName: productRaw.name || producto.modelo,
            availableSizes: visibleTallas.map((t) => t.label),
        });
    }, [productRaw.categories, productRaw.name, producto.liga, producto.modelo, visibleTallas]);

    const siblings = productRaw.sibling_colors || [];
    const showVersionSelector = Boolean(
        opciones?.versiones &&
            opciones.versiones.length > 0 &&
            !(
                opciones.versiones.length === 1 &&
                /^est[aá]ndar$/i.test(opciones.versiones[0].label.trim())
            )
    );

    let currentStep = 0;
    const colorStepNum = siblings.length > 1 ? ++currentStep : null;
    const versionStepNum = showVersionSelector ? ++currentStep : null;
    const sizeStepNum = opciones?.tallas && opciones.tallas.length > 0 ? ++currentStep : null;
    const patchStepNum =
        !isShoe && opciones?.parches && opciones.parches.length > 0 ? ++currentStep : null;

    const brandForConversion =
        productRaw.brands?.name || producto.brands?.name || producto.equipo || null;
    const genderForConversion = productRaw.gender || producto.gender || null;

    const hasEmptySizesForVersion = Boolean(
        versionSeleccionada &&
            opciones?.variantSizesMap &&
            (!opciones.variantSizesMap[versionSeleccionada.id] ||
                opciones.variantSizesMap[versionSeleccionada.id].length === 0)
    );

    return (
        <div className="space-y-5">
            <ProductColorwaySelector
                currentProductId={productRaw.id}
                stepNumber={colorStepNum}
                colorName={productRaw.color_name}
                colorHex={productRaw.color_hex}
                siblings={siblings}
            />

            {showVersionSelector && opciones.versiones && (
                <ProductVersionSelector
                    versiones={opciones.versiones}
                    stepNumber={versionStepNum}
                    versionSeleccionada={versionSeleccionada}
                    preciosPorVersion={opciones.preciosPorVersion || {}}
                    originalesPorVersion={opciones.originalesPorVersion || {}}
                    fallbackPrice={producto.precio}
                    isShoe={isShoe}
                    onSelectVersion={(v, price, original) => {
                        setVersionSeleccionada(v);
                        setPrecioActual(price);
                        setPrecioOriginalActual(original);
                    }}
                />
            )}

            {opciones?.tallas && opciones.tallas.length > 0 && (
                <ProductSizeSelector
                    visibleTallas={visibleTallas}
                    stepLabel={
                        sizeStepNum && currentStep > 1
                            ? `${sizeStepNum}. Elegí tu talla`
                            : 'Elegí tu talla'
                    }
                    tallaSeleccionada={tallaSeleccionada}
                    onSelectTalla={setTallaSeleccionada}
                    onOpenRecommender={() => setShowSizeRecommender(true)}
                    isShoe={isShoe}
                    shoeUnit={shoeUnit}
                    onShoeUnitChange={handleShoeUnitChange}
                    gender={genderForConversion}
                    brandName={brandForConversion}
                    hasEmptySizesForVersion={hasEmptySizesForVersion}
                    sizeMissing={sizeMissing}
                />
            )}

            {showSizeRecommender && (
                <SizeRecommenderModal
                    isOpen
                    onClose={() => setShowSizeRecommender(false)}
                    productName={productRaw.name || producto.modelo}
                    categoryName={productRaw.categories?.name || producto.liga}
                    categorySlug={productRaw.categories?.slug}
                    genderRaw={genderForConversion}
                    brandName={brandForConversion || (isShoe ? 'Calzado' : 'Camisetas')}
                    versionName={versionSeleccionada?.label || 'Estándar'}
                    availableSizes={visibleTallas.map((t) => t.label)}
                    onSelectSize={(sizeLabel) => {
                        const matchingTalla = visibleTallas.find((t) => {
                            if (t.label.trim().toLowerCase() === sizeLabel.trim().toLowerCase()) {
                                return true;
                            }
                            if (isShoe) {
                                const conv = convertShoeSizeLabel(
                                    t.label,
                                    'US',
                                    genderForConversion,
                                    brandForConversion
                                );
                                return (
                                    conv.usLabel.toLowerCase() === sizeLabel.trim().toLowerCase() ||
                                    conv.euLabel.toLowerCase() === sizeLabel.trim().toLowerCase()
                                );
                            }
                            return false;
                        });

                        if (matchingTalla) {
                            setTallaSeleccionada(matchingTalla);
                            if (isShoe) {
                                const conv = convertShoeSizeLabel(
                                    matchingTalla.label,
                                    shoeUnit,
                                    genderForConversion,
                                    brandForConversion
                                );
                                toast.success(`Talla ${conv.usLabel} US (${conv.euLabel} EU) seleccionada`);
                            } else {
                                toast.success(`Talla ${matchingTalla.label} seleccionada`);
                            }
                        }
                    }}
                />
            )}

            {!isShoe && (
                <ProductDorsalSection
                    parches={opciones?.parches}
                    patchStepNum={patchStepNum}
                    parcheSeleccionado={parcheSeleccionado}
                    setParcheSeleccionado={setParcheSeleccionado}
                    allowsCustomization={producto.allows_customization !== false}
                    dorsales={opciones?.dorsales}
                    quiereDorsal={quiereDorsal}
                    setQuiereDorsal={setQuiereDorsal}
                    modoDorsal={modoDorsal}
                    setModoDorsal={setModoDorsal}
                    jugadorSeleccionado={jugadorSeleccionado}
                    setJugadorSeleccionado={setJugadorSeleccionado}
                    numeroPersonalizado={numeroPersonalizado}
                    setNumeroPersonalizado={setNumeroPersonalizado}
                    nombrePersonalizado={nombrePersonalizado}
                    setNombrePersonalizado={setNombrePersonalizado}
                />
            )}
        </div>
    );
}
