'use client';

import { useState, useEffect, useCallback } from 'react';
import { SelectedOption } from '@/types/productCustomizer';
import { BUSINESS_LOGIC } from '@/lib/constants';
import { isShoeProduct, convertShoeSizeLabel } from '@/lib/utils/shoeSizes';
import { PRODUCT_SHARE_MESSAGE } from '@/lib/config/share';
import type { SharePayload } from '@/lib/share';

interface ProductShareInfo {
    slug?: string;
    modelo: string;
    equipo: string;
    precio?: number;
    liga?: string;
    color_name?: string | null;
    gender?: string | null;
    brands?: { name: string } | null;
    categories?: { name: string; slug?: string | null } | null;
}

interface UseProductShareProps {
    producto: ProductShareInfo;
    versionSeleccionada: SelectedOption | null;
    tallaSeleccionada: SelectedOption | null;
    parcheSeleccionado: SelectedOption | null;
    quiereDorsal: boolean;
    modoDorsal: string;
    jugadorSeleccionado: { id: string; numero: string; nombre: string } | null;
    numeroPersonalizado: string;
    nombrePersonalizado: string;
    precioConRecargo: number;
}

export function useProductShare({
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
}: UseProductShareProps) {
    const [shareCount, setShareCount] = useState<number | null>(null);

    // 📊 Cargar contador de compartidos
    useEffect(() => {
        if (!producto.slug) return;
        fetch(`/api/analytics/share?slug=${encodeURIComponent(producto.slug)}`)
            .then((r) => r.json())
            .then((data) => {
                if (data.count > 0) setShareCount(data.count);
            })
            .catch(() => {});
    }, [producto.slug]);

    const buildShareUrl = useCallback(() => {
        if (typeof window === 'undefined') return '';
        const base = `${window.location.origin}${window.location.pathname}`;
        const params = new URLSearchParams();
        if (versionSeleccionada) params.set('v', versionSeleccionada.label);
        if (tallaSeleccionada) params.set('t', tallaSeleccionada.label);
        if (parcheSeleccionado) params.set('p', parcheSeleccionado.label);
        if (quiereDorsal) {
            if (modoDorsal === 'jugador' && jugadorSeleccionado) {
                params.set('d', 'j');
                params.set('ji', jugadorSeleccionado.numero);
            } else if (modoDorsal === 'personalizado') {
                params.set('d', 'c');
                if (numeroPersonalizado) params.set('cn', numeroPersonalizado);
                if (nombrePersonalizado) params.set('cno', encodeURIComponent(nombrePersonalizado));
            }
        }
        const qs = params.toString();
        return qs ? `${base}?${qs}` : base;
    }, [
        versionSeleccionada,
        tallaSeleccionada,
        parcheSeleccionado,
        quiereDorsal,
        modoDorsal,
        jugadorSeleccionado,
        numeroPersonalizado,
        nombrePersonalizado,
    ]);

    const trackShare = () => {
        if (
            typeof window !== 'undefined' &&
            (window as unknown as { gtag?: (type: string, action: string, data: Record<string, unknown>) => void }).gtag
        ) {
            (window as unknown as { gtag: (type: string, action: string, data: Record<string, unknown>) => void }).gtag(
                'event',
                'share_kit',
                {
                    product_slug: producto.slug,
                    product_name: producto.modelo,
                    team_name: producto.equipo,
                }
            );
        }
        fetch('/api/analytics/share', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                product_slug: producto.slug,
                product_name: producto.modelo,
                team_name: producto.equipo,
            }),
        }).catch(() => {});
    };

    const getShareData = (): SharePayload => ({
        title: `${producto.equipo} – ${producto.modelo}`,
        message: PRODUCT_SHARE_MESSAGE,
        url: buildShareUrl(),
    });

    const handleShareWhatsApp = () => {
        trackShare();
        const shareUrl = buildShareUrl();
        const precio = precioConRecargo || producto.precio || 0;

        const dorsalNombre = quiereDorsal
            ? (modoDorsal === 'jugador' ? jugadorSeleccionado?.nombre : nombrePersonalizado) || null
            : null;
        const dorsalNumero = quiereDorsal
            ? (modoDorsal === 'jugador' ? jugadorSeleccionado?.numero : numeroPersonalizado) || null
            : null;

        if (
            typeof window !== 'undefined' &&
            (window as unknown as { trackEvent?: (type: string, data: Record<string, unknown>) => void }).trackEvent
        ) {
            (window as unknown as { trackEvent: (type: string, data: Record<string, unknown>) => void }).trackEvent(
                'whatsapp_click',
                {
                    slug: producto.slug || null,
                    productName: producto.modelo,
                    teamName: producto.equipo,
                    version: versionSeleccionada?.label || null,
                    talla: tallaSeleccionada?.label || null,
                    parche: parcheSeleccionado?.label || null,
                    dorsalNombre,
                    dorsalNumero,
                    precio,
                }
            );
        }

        const isShoe = isShoeProduct({
            categoryName: producto.categories?.name || producto.liga,
            categorySlug: producto.categories?.slug,
            productName: producto.modelo,
            availableSizes: tallaSeleccionada ? [tallaSeleccionada.label] : [],
        });

        const lines: string[] = [
            isShoe
                ? `¡Hola *90+5 Store*! Quiero pedir estos tenis:`
                : `¡Hola *90+5 Store*! Quiero pedir esta camiseta:`,
            `*${producto.equipo} – ${producto.modelo}*`,
            '',
        ];

        const config: string[] = [];
        if (producto.color_name) {
            config.push(`• Color: ${producto.color_name}`);
        }
        if (
            versionSeleccionada &&
            versionSeleccionada.label.toLowerCase() !== 'estándar' &&
            versionSeleccionada.label.toLowerCase() !== 'estandar'
        ) {
            config.push(`• Versión: ${versionSeleccionada.label}`);
        }
        if (tallaSeleccionada) {
            if (isShoe) {
                const conv = convertShoeSizeLabel(
                    tallaSeleccionada.label,
                    'US',
                    producto.gender,
                    producto.brands?.name || producto.equipo
                );
                const sizeDisplay = conv.isShoeNumeric
                    ? `${conv.usLabel} US / ${conv.euLabel} EU`
                    : tallaSeleccionada.label;
                config.push(`• Talla: ${sizeDisplay}`);
            } else {
                config.push(`• Talla: ${tallaSeleccionada.label}`);
            }
        }
        if (parcheSeleccionado) config.push(`• Parche: ${parcheSeleccionado.label}`);
        if (quiereDorsal) {
            if (modoDorsal === 'jugador' && jugadorSeleccionado) {
                config.push(`• Dorsal: ${jugadorSeleccionado.numero} – ${jugadorSeleccionado.nombre}`);
            } else if (modoDorsal === 'personalizado' && (numeroPersonalizado || nombrePersonalizado)) {
                const dorsal = [numeroPersonalizado, nombrePersonalizado].filter(Boolean).join(' – ');
                config.push(`• Dorsal: ${dorsal}`);
            }
        }

        if (config.length > 0) {
            lines.push(`*Mi configuración:*`);
            lines.push(...config);
            lines.push('');
        }

        if (precio > 0) lines.push(`*Precio: L${precio.toLocaleString('es-HN')}*`);
        lines.push('');
        lines.push(`Enlace del producto:`);
        lines.push(shareUrl);

        const text = encodeURIComponent(lines.join('\n'));
        window.open(
            `https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${text}`,
            '_blank',
            'noopener,noreferrer'
        );
    };

    return {
        shareCount,
        buildShareUrl,
        getShareData,
        trackShare,
        handleShareWhatsApp,
    };
}
