'use client';

import { useMemo } from 'react';
import { cartEmailProduct, composeAlert, modelEmailProduct } from '@/lib/alerts/composeAlert';
import { renderStoreEmail } from '@/lib/communications/storeEmail';
import type { AlertKind, AlertSamples, CustomerAlertsSettings } from '@/lib/config/customerAlerts';
import { INFO_ROUTES } from '@/lib/config/routes';
import { LABEL } from '@/components/admin/ui/styles';
import EmailFrame from './EmailFrame';

/** Cómo le llega el aviso al cliente, con productos y fechas reales de la tienda. */
export default function AlertPreview({ kind, settings, samples }: { kind: AlertKind; settings: CustomerAlertsSettings; samples: AlertSamples }) {
    const { subject, html } = useMemo(() => {
        const [first] = samples.products;
        const content = {
            cart: {
                path: '/',
                products: samples.products.slice(0, 1).map((product) =>
                    cartEmailProduct({
                        equipo: product.teams?.name ?? '',
                        modelo: product.name,
                        talla: 'M',
                        dorsalNumero: '10',
                        dorsalNombre: null,
                        precio: product.price,
                        cantidad: 1,
                        imagen: product.image_url ?? '',
                    })
                ),
            },
            closing: { path: '/', variables: { cierre: samples.closing }, highlight: samples.closing, products: (samples.closingChosen.length > 0 ? samples.closingChosen : samples.closingAutomatic).map(modelEmailProduct) },
            team: {
                path: '/',
                variables: { equipo: first?.teams?.name ?? 'tu equipo' },
                products: samples.products.filter(({ teams }) => teams?.name === first?.teams?.name).map(modelEmailProduct),
            },
        }[kind];
        return renderStoreEmail(composeAlert(kind, settings, content), INFO_ROUTES.unsubscribe);
    }, [kind, settings, samples]);

    return (
        <div>
            <p className={LABEL}>Así le llega al cliente</p>
            <p className="mt-1.5 mb-3 text-sm text-neutral-400 break-words">
                Asunto: <span className="font-bold text-white">{subject}</span>
            </p>
            <EmailFrame html={html} />
            <p className="mt-2 text-xs text-neutral-400">Es un ejemplo: el cliente ve sus propios productos.</p>
        </div>
    );
}
