import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import IconButton from '@/components/admin/ui/IconButton';
import { LABEL } from '@/components/admin/ui/styles';
import Thumb from '@/components/admin/ui/Thumb';
import type { HitGroup, SearchHit } from './useAdminSearch';

interface SearchHitsProps {
    groups: HitGroup[];
    /** La que se abre con Enter. */
    selected?: SearchHit;
    onOpen: () => void;
}

export const hitDomId = (hit: SearchHit) => `hit-${hit.id}`;

export default function SearchHits({ groups, selected, onOpen }: SearchHitsProps) {
    return (
        <>
            {groups.map(({ title, hits }) => (
                <section key={title} aria-label={title} className="pt-4">
                    <h2 className={`${LABEL} px-2 pb-1`}>{title}</h2>
                    <ul>
                        {hits.map((hit) => {
                            const Icon = hit.icon;
                            const detail = hit.details.filter(Boolean).join(' · ');
                            return (
                                <li key={hit.id} id={hitDomId(hit)} className={`flex items-center gap-1 rounded-xl px-2 ${hit === selected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'}`}>
                                    <Link href={hit.href} onClick={onOpen} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2">
                                        <Thumb image={hit.image}>
                                            <Icon aria-hidden className="h-4 w-4" />
                                        </Thumb>
                                        <span className="min-w-0 flex-1">
                                            <span className="block break-words text-sm font-bold text-white">{hit.title}</span>
                                            {detail && <span className="mt-0.5 block break-words text-xs text-neutral-400">{detail}</span>}
                                        </span>
                                        {hit.value && <span className="shrink-0 text-sm font-bold text-white">{hit.value}</span>}
                                    </Link>
                                    {hit.chat && <IconButton icon={MessageCircle} label={`Escribir a ${hit.title} por WhatsApp`} href={hit.chat} />}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
        </>
    );
}
