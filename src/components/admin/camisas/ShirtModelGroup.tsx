import Image from 'next/image';
import Link from 'next/link';
import { editProductPath } from '@/lib/config/routes';
import type { ShirtGroup } from '@/lib/orders/pendingShirts';
import ShirtRow from './ShirtRow';

interface ShirtModelGroupProps {
    group: ShirtGroup;
    selected: Set<string>;
    onToggle: (keys: string[]) => void;
}

/** Un modelo con todas las camisas pendientes de esa versión, ordenadas por talla. */
export default function ShirtModelGroup({ group, selected, onToggle }: ShirtModelGroupProps) {
    const [first] = group.shirts;
    const keys = group.shirts.map((s) => s.key);
    const allSelected = keys.every((k) => selected.has(k));

    return (
        <section aria-label={`${first.team} ${first.model}`} className="py-4 first:pt-0 last:pb-0">
            <div className="flex items-center gap-3">
                <div className="w-11 h-14 rounded-lg overflow-hidden bg-white/[0.04] relative shrink-0">
                    {first.image && <Image src={first.image} alt="" fill sizes="44px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                    <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug break-words">
                        {first.productId ? (
                            <Link href={editProductPath(first.productId)} className="hover:underline underline-offset-4">
                                {first.model}
                            </Link>
                        ) : (
                            first.model
                        )}
                    </h3>
                    <p className="text-xs text-neutral-400">
                        {[first.team, first.version, first.season, group.shirts.length === 1 ? '1 camisa' : `${group.shirts.length} camisas`].filter(Boolean).join(' · ')}
                    </p>
                </div>
                {keys.length > 1 && (
                    <button
                        type="button"
                        onClick={() => onToggle(allSelected ? keys : keys.filter((k) => !selected.has(k)))}
                        className="min-h-[44px] px-2 text-xs font-semibold text-neutral-400 hover:text-white shrink-0"
                    >
                        {allSelected ? 'Quitar todas' : 'Elegir todas'}
                    </button>
                )}
            </div>
            <ul className="mt-1 divide-y divide-white/[0.06]">
                {group.shirts.map((shirt) => (
                    <ShirtRow key={shirt.key} shirt={shirt} selected={selected.has(shirt.key)} onToggle={() => onToggle([shirt.key])} />
                ))}
            </ul>
        </section>
    );
}
