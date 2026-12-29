import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import CopyButton from '@/components/admin/CopyButton';
import { CARD } from '@/components/admin/surfaces';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { mapsSearchUrl } from '@/lib/config/externalLinks';
import { emailOrderPath } from '@/lib/config/routes';
import type { OrderDetailData } from './types';

/** A quién y adónde se entrega. El costo del envío se cambia en «Cobro», junto al total. */
export default function OrderCustomerCard({ order }: { order: OrderDetailData }) {
    const { customer_name, customer_phone, customer_email, shipping_address, shipping_municipality, shipping_department } = order;
    const place = [shipping_municipality, shipping_department].filter(Boolean).join(', ');
    const address = [shipping_address, place].filter(Boolean).join(', ');
    return (
        <section className={CARD}>
            <SectionHeader title="Entrega" />
            <p className="text-base font-bold text-white">{customer_name}</p>
            <p className="mt-1 break-words text-sm leading-relaxed text-neutral-400">
                {[customer_phone, customer_email].filter(Boolean).join(' · ') || 'No dejó teléfono ni correo'}
            </p>
            <p className="mt-3 break-words text-sm font-semibold leading-relaxed text-neutral-200">{shipping_address || (place ? '' : 'Retira en persona')}</p>
            {place && <p className="text-sm text-neutral-400">{place}</p>}
            <div className="mt-2 flex flex-wrap gap-x-5 border-t border-white/[0.06] pt-1">
                {address && <CopyButton label="Copiar datos de envío" text={[customer_name, customer_phone && `Tel: ${customer_phone}`, address].filter(Boolean).join('\n')} />}
                {address && (
                    <a href={mapsSearchUrl(`${address}, Honduras`)} target="_blank" rel="noopener noreferrer" className={TEXT_BUTTON}>
                        <MapPin aria-hidden className="h-4 w-4" />
                        Ver en el mapa
                    </a>
                )}
                {customer_phone && (
                    <a href={`tel:${customer_phone}`} className={TEXT_BUTTON}>
                        <Phone aria-hidden className="h-4 w-4" />
                        Llamar
                    </a>
                )}
                {customer_email && (
                    <Link href={emailOrderPath(order.id)} className={TEXT_BUTTON}>
                        <Mail aria-hidden className="h-4 w-4" />
                        Enviar correo
                    </Link>
                )}
            </div>
        </section>
    );
}
