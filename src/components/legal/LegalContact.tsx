import Link from 'next/link';
import { INFO_ROUTES } from '@/lib/config/routes';
import { CONTACT, SITE_CONFIG } from '@/lib/config/site';
import { legalIdentityRows, type StoreIdentity } from '@/lib/config/storeIdentity';

/** Cierre común de las políticas: quién responde y cómo escribirle. */
export default function LegalContact({ identity }: { identity: StoreIdentity }) {
    const rows = legalIdentityRows(identity);
    return (
        <>
            {rows.length > 0 && (
                <ul>
                    {rows.map(({ label, value }) => <li key={label}><strong>{label}:</strong> {value}</li>)}
                </ul>
            )}
            <p>
                {SITE_CONFIG.name}, {SITE_CONFIG.location}. Escribinos a{' '}
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> o por{' '}
                <Link href={INFO_ROUTES.contact}>nuestros canales de contacto</Link>.
            </p>
        </>
    );
}
