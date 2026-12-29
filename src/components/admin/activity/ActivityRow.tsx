'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Camera, ChevronDown, CreditCard, LayoutTemplate, Package, Shirt, Tag, Trash2 } from 'lucide-react';
import Thumb from '@/components/admin/ui/Thumb';
import { groupTimes, groupTitle, type ActivityEntry, type ActivityGroup } from '@/lib/audit/activity';
import { ADMIN_LOG_AREAS } from '@/lib/config/adminLog';

const ICONS: Record<(typeof ADMIN_LOG_AREAS)[number]['value'], typeof Shirt> = {
    productos: Shirt,
    fotos: Camera,
    pedidos: Package,
    descuentos: Tag,
    dinero: CreditCard,
    portada: LayoutTemplate,
};

function iconOf({ action, danger }: ActivityEntry) {
    if (danger) return Trash2;
    const area = ADMIN_LOG_AREAS.find(({ actions }) => (actions as readonly string[]).includes(action));
    return area ? ICONS[area.value] : Shirt;
}

interface RowProps {
    image: string | null;
    icon: typeof Shirt;
    title: string;
    detail: string;
    time?: string;
    danger?: boolean;
    children?: React.ReactNode;
}

/** Una fila; si tiene más que contar, se abre al tocarla. */
function Row({ image, icon: Icon, title, detail, time, danger = false, children }: RowProps) {
    const [open, setOpen] = useState(false);
    const content = (
        <>
            <Thumb image={image}>
                <Icon aria-hidden className="h-4 w-4" />
            </Thumb>
            <span className="min-w-0 flex-1">
                <span className={`block text-sm font-bold ${danger ? 'text-rose-400' : 'text-white'}`}>{title}</span>
                {detail && <span className="block break-words text-xs text-neutral-400">{detail}</span>}
            </span>
            {time && <span className="shrink-0 text-xs tabular-nums text-neutral-400">{time}</span>}
            {children && <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />}
        </>
    );
    const className = 'flex min-h-16 w-full items-center gap-3 py-2.5 text-left';
    if (!children) return <div className={className}>{content}</div>;
    return (
        <>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={className}>
                {content}
            </button>
            {open && <div className="pb-3 sm:pl-14">{children}</div>}
        </>
    );
}

function Photo({ src, label }: { src: string; label: string }) {
    return (
        <figure className="min-w-0 flex-1 max-w-40">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-white/[0.04]">
                <Image src={src} alt="" fill sizes="160px" className="object-contain" />
            </div>
            <figcaption className="pt-1 text-center text-xs text-neutral-400">{label}</figcaption>
        </figure>
    );
}

function EntryDetail({ entry, showAdmin }: { entry: ActivityEntry; showAdmin: boolean }) {
    return (
        <div className="space-y-2">
            {entry.photos && (
                <div className="flex gap-3">
                    <Photo src={entry.photos.before} label="Antes" />
                    <Photo src={entry.photos.after} label="Ahora" />
                </div>
            )}
            {entry.changes.length > 0 && (
                <dl className="space-y-1.5 text-sm">
                    {entry.changes.map((change, index) => (
                        <div key={index} className="break-words">
                            <dt className="inline text-neutral-400">{change.label}: </dt>
                            <dd className="inline text-white">
                                {change.before} → <strong>{change.after}</strong>
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
            {entry.note && <p className="text-sm text-neutral-300">{entry.note}</p>}
            {showAdmin && <p className="break-all text-xs text-neutral-400">Lo hizo {entry.admin}</p>}
            {entry.link && (
                <Link href={entry.link.href} className="inline-flex min-h-11 items-center text-sm font-bold text-white hover:underline underline-offset-4">
                    {entry.link.label} →
                </Link>
            )}
        </div>
    );
}

function EntryRow({ entry, showAdmin }: { entry: ActivityEntry; showAdmin: boolean }) {
    const [change] = entry.changes;
    const summary =
        entry.changes.length === 1
            ? `${change.label}: ${change.before} → ${change.after}`
            : entry.changes.length > 1
              ? `${change.label} y ${entry.changes.length - 1} más`
              : '';
    const hasMore = showAdmin || entry.photos || entry.changes.length > 0 || entry.note || entry.link;
    return (
        <Row
            image={entry.image}
            icon={iconOf(entry)}
            title={entry.title}
            detail={[entry.subject, summary].filter(Boolean).join(' · ')}
            time={entry.time}
            danger={entry.danger}
        >
            {hasMore && <EntryDetail entry={entry} showAdmin={showAdmin} />}
        </Row>
    );
}

export default function ActivityRow({ group, showAdmin }: { group: ActivityGroup; showAdmin: boolean }) {
    const [first] = group.entries;
    if (group.entries.length === 1) return <EntryRow entry={first} showAdmin={showAdmin} />;
    return (
        <Row image={first.image} icon={iconOf(first)} title={groupTitle(group)} detail={groupTimes(group)}>
            <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {group.entries.map((entry) => (
                    <li key={entry.id}>
                        <EntryRow entry={entry} showAdmin={showAdmin} />
                    </li>
                ))}
            </ul>
        </Row>
    );
}
