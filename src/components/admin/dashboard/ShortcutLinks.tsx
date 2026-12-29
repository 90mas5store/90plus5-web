import Link from 'next/link';
import { Activity, Plus, Shirt, Tag } from 'lucide-react';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import ShareShortcut from './ShareShortcut';

const LINKS = [
    { label: 'Nuevo producto', href: ADMIN_ROUTES.newProduct, icon: Plus },
    { label: 'Camisas', href: ADMIN_ROUTES.shirts, icon: Shirt },
    { label: 'Cupones', href: ADMIN_ROUTES.discounts, icon: Tag },
    { label: 'Analíticas', href: ADMIN_ROUTES.analytics, icon: Activity },
];

export default function ShortcutLinks() {
    return (
        <nav aria-label="Atajos" className="grid grid-cols-2 gap-2">
            {LINKS.map(({ label, href, icon: Icon }) => (
                <Link key={href} href={href} className={ADD_BUTTON}>
                    <Icon aria-hidden className="h-4 w-4 shrink-0" />
                    {label}
                </Link>
            ))}
            <ShareShortcut />
        </nav>
    );
}
