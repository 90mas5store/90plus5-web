import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, Palette, Trash2 } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import { ADMIN_ROUTES, editProductPath, newColorPath, productPath } from '@/lib/config/routes';
import type { QueuePlace } from '@/lib/products/editor/productQueue';
import type { ProductForm } from '../useProductForm';
import Switch from '@/components/admin/ui/Switch';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';

interface EditorHeaderProps {
    form: ProductForm;
    place: QueuePlace | null;
    onDelete: () => void;
}

const STEP = 'flex h-11 w-11 items-center justify-center rounded-xl text-neutral-300 hover:bg-white/10 hover:text-white active:scale-95 transition-all';

function Step({ id, label, icon: Icon }: { id: string | null; label: string; icon: typeof ChevronLeft }) {
    if (!id) {
        return (
            <span aria-hidden className={`${STEP} pointer-events-none opacity-30`}>
                <Icon className="h-5 w-5" />
            </span>
        );
    }
    return (
        <Link href={editProductPath(id)} aria-label={label} title={label} className={STEP}>
            <Icon className="h-5 w-5" />
        </Link>
    );
}

export default function EditorHeader({ form, place, onDelete }: EditorHeaderProps) {
    const { productId, draft, saved, catalogs } = form;
    const { formData } = draft;
    const team = catalogs.teams.find((t) => t.id === formData.team_id)?.name;
    const brand = catalogs.brands.find((b) => b.id === formData.brand_id)?.name;
    const subtitle = [team ?? brand, formData.season].filter(Boolean).join(' · ');

    return (
        <header className="space-y-2">
            <div className="flex min-h-11 items-center justify-between gap-3">
                <Link href={ADMIN_ROUTES.products} className={TEXT_BUTTON}>
                    <ArrowLeft aria-hidden className="h-4 w-4" />
                    Productos
                </Link>
                {place && (
                    <nav aria-label="Pasar de producto" className="flex items-center gap-1 text-xs text-neutral-400">
                        <Step id={place.previous} label="Producto anterior" icon={ChevronLeft} />
                        <span className="font-mono">
                            {place.position} de {place.total}
                        </span>
                        <Step id={place.next} label="Producto siguiente" icon={ChevronRight} />
                    </nav>
                )}
            </div>
            <div className={`${CARD} !py-4 md:flex md:items-center md:justify-between md:gap-6`}>
                <div className="flex items-start justify-between gap-4 md:contents">
                    <div className="min-w-0 md:flex-1">
                        <h1 className="line-clamp-2 text-xl font-black tracking-tight text-white sm:text-2xl">
                            {formData.name || (productId ? 'Sin nombre' : 'Producto nuevo')}
                        </h1>
                        {subtitle && <p className="mt-0.5 truncate text-xs text-neutral-400 sm:text-sm">{subtitle}</p>}
                    </div>
                    <div className="md:order-last">
                        <Switch
                            inline
                            label={formData.active ? 'Visible' : 'Oculto'}
                            checked={formData.active}
                            onChange={(active) => form.setFields({ active })}
                        />
                    </div>
                </div>
                {productId && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-5 md:mt-0">
                        {saved.formData.active && (
                            <a href={productPath(saved.formData.slug)} target="_blank" rel="noopener noreferrer" className={TEXT_BUTTON}>
                                <ExternalLink aria-hidden className="h-4 w-4" />
                                Ver en la tienda
                            </a>
                        )}
                        <Link href={newColorPath(productId)} className={TEXT_BUTTON}>
                            <Palette aria-hidden className="h-4 w-4" />
                            Otro color
                        </Link>
                        <button type="button" onClick={onDelete} className={`${TEXT_BUTTON} hover:!text-red-400`}>
                            <Trash2 aria-hidden className="h-4 w-4" />
                            Eliminar
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}
