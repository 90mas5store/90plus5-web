import { ADMIN_LOG, ADMIN_LOG_LABELS, ADMIN_LOG_PLURALS, type AdminLogAction } from '@/lib/config/adminLog';
import { editProductPath, orderPath } from '@/lib/config/routes';
import { STORE_TIMEZONE, formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import type { Change } from '@/lib/products/editor/productChanges';

/** Convierte los registros de `admin_logs`, nuevos y viejos, en algo que se pueda leer. */

export interface AdminLogRow {
    id: string;
    admin_email: string;
    action: string;
    details: Record<string, unknown> | null;
    created_at: string;
}

export interface ActivityEntry {
    id: string;
    action: string;
    title: string;
    /** De qué se trata: la camisa, el pedido, el banco. */
    subject: string;
    changes: Change[];
    note: string | null;
    image: string | null;
    /** Foto anterior y nueva, cuando cambió. */
    photos: { before: string; after: string } | null;
    link: { href: string; label: string } | null;
    danger: boolean;
    admin: string;
    day: string;
    time: string;
}

export interface ActivityGroup {
    key: string;
    entries: ActivityEntry[];
}

/** Desde cuántas veces seguidas se junta la misma acción en una sola fila. */
const GROUP_FROM = 3;
const DANGER = /^(DELETE|TRASH)_/;
const ARROW = ' → ';

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);
const isUrl = (value: unknown): value is string => typeof value === 'string' && /^https?:\/\//.test(value);
const isChange = (value: unknown): value is Change => !!value && typeof (value as Change).label === 'string';

const timeOf = (iso: string) =>
    new Intl.DateTimeFormat('es-HN', { hour: 'numeric', minute: '2-digit', timeZone: STORE_TIMEZONE }).format(new Date(iso));

/** Los registros de cuentas y banners guardan «Titular: antes → después»; el resto son datos sueltos. */
function readPairs(details: Record<string, unknown>): { changes: Change[]; facts: string[] } {
    const changes: Change[] = [];
    const facts: string[] = [];
    for (const [label, value] of Object.entries(details)) {
        if (!/^\p{Lu}/u.test(label) || typeof value !== 'string') continue;
        const [before, after] = value.split(ARROW);
        if (after !== undefined) changes.push({ label, before, after });
        else facts.push(value);
    }
    return { changes, facts };
}

export function toEntry(row: AdminLogRow): ActivityEntry {
    const details = row.details ?? {};
    const { changes, facts } = readPairs(details);
    const productId = text(details.product_id);
    const orderId = text(details.order_id);
    const received = Array.isArray(details.items) ? details.items.length : 0;
    const changed = Array.isArray(details.changes) ? details.changes.filter(isChange) : changes;
    // Lo que más se busca en el registro: quién movió un precio
    const onlyPrice = row.action === ADMIN_LOG.productUpdated && changed.length > 0 && changed.every(({ label }) => label.startsWith('Precio'));

    return {
        id: row.id,
        action: row.action,
        title: onlyPrice ? 'Precio cambiado' : ADMIN_LOG_LABELS[row.action as AdminLogAction] ?? row.action.replaceAll('_', ' ').toLowerCase(),
        subject:
            text(details.subject) ??
            ([text(details.product), text(details.owner)].filter(Boolean).join(' · ') ||
                (received > 0 && (received === 1 ? 'En 1 renglón de pedido' : `En ${received} renglones de pedido`)) ||
                facts.slice(0, 3).join(' · ')),
        changes: changed,
        note: text(details.note),
        image: [details.image, details.after].find(isUrl) ?? null,
        photos: isUrl(details.before) && isUrl(details.after) ? { before: details.before, after: details.after } : null,
        link: productId
            ? { href: editProductPath(productId), label: 'Abrir producto' }
            : orderId
              ? { href: orderPath(orderId), label: 'Abrir pedido' }
              : null,
        danger: DANGER.test(row.action),
        admin: row.admin_email,
        day: formatDateKeyInStoreTz(row.created_at),
        time: timeOf(row.created_at),
    };
}

const same = (a: ActivityEntry, b: ActivityEntry) => a.action === b.action && a.admin === b.admin;

/** Por día y, dentro del día, lo repetido junto: doce fotos cambiadas seguidas son una sola fila. */
export function groupActivity(entries: ActivityEntry[]): { day: string; groups: ActivityGroup[] }[] {
    const days: { day: string; groups: ActivityGroup[] }[] = [];
    for (const entry of entries) {
        let day = days.at(-1);
        if (day?.day !== entry.day) days.push((day = { day: entry.day, groups: [] }));
        const last = day.groups.at(-1);
        // Lo borrado se ve siempre, uno por uno
        if (last && !entry.danger && same(last.entries[0], entry)) last.entries.push(entry);
        else day.groups.push({ key: entry.id, entries: [entry] });
    }
    return days.map(({ day, groups }) => ({
        day,
        groups: groups.flatMap((group) =>
            group.entries.length >= GROUP_FROM ? [group] : group.entries.map((entry) => ({ key: entry.id, entries: [entry] }))
        ),
    }));
}

export function groupTitle({ entries }: ActivityGroup): string {
    const plural = ADMIN_LOG_PLURALS[entries[0].action as AdminLogAction];
    return plural ? `${entries.length} ${plural}` : `${entries[0].title} · ${entries.length} veces`;
}

export const groupTimes = ({ entries }: ActivityGroup) => {
    const first = entries.at(-1).time;
    const last = entries[0].time;
    return first === last ? `A las ${first}` : `Entre ${first} y ${last}`;
};

export function dayLabel(day: string, today: string, yesterday: string): string {
    if (day === today) return 'Hoy';
    if (day === yesterday) return 'Ayer';
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' };
    if (day.slice(0, 4) !== today.slice(0, 4)) options.year = 'numeric';
    const label = new Intl.DateTimeFormat('es-HN', options).format(new Date(`${day}T00:00:00Z`));
    return label.charAt(0).toUpperCase() + label.slice(1);
}
