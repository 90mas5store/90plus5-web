import { NextResponse } from 'next/server';
import { revalidatePaymentPages } from '@/lib/config/revalidatePayments';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminUser } from '@/lib/auth/getAdminUser';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { getN1coConfig, isN1coConfigured } from '@/lib/n1co/config';
import type { BankAccountRecord, PaymentMethodRecord } from '@/lib/config/banks';
import { describePaymentSettingChange } from '@/lib/payments/paymentSettingsChange';
import { recordPaymentSettingsChange } from '@/lib/payments/recordPaymentSettingsChange';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type Row = Record<string, unknown>;

const TABLES = {
    method: { name: 'payment_methods', altKey: 'code', order: 'sort_order' },
    bank: { name: 'bank_accounts', altKey: 'slug', order: 'orden' },
} as const;

type SettingType = keyof typeof TABLES;

const isUuid = (value: unknown): value is string =>
    typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

const isPaypal = (method: PaymentMethodRecord) => method.code === 'paypal' || method.type === 'paypal';

function toMethodRecord(data: Partial<PaymentMethodRecord>) {
    return {
        code: data.code || `pago_${Date.now()}`,
        name: data.name?.trim(),
        description: data.description || '',
        type: data.type || 'otro',
        active: data.active ?? true,
        is_coming_soon: data.is_coming_soon ?? false,
        sort_order: data.sort_order ?? 1,
        instructions: data.instructions || '',
    };
}

function toBankRecord(data: Partial<BankAccountRecord>) {
    return {
        slug: data.slug || `banco-${Date.now()}`,
        banco: data.banco?.trim(),
        titular: data.titular?.trim(),
        numero: data.numero?.trim(),
        tipo: data.tipo,
        logo: data.logo || null,
        activo: data.activo ?? true,
        orden: data.orden ?? 1,
    };
}

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const supabase = createAdminClient();
        const [methods, banks] = await Promise.all([
            supabase.from(TABLES.method.name).select('*').order(TABLES.method.order, { ascending: true }),
            supabase.from(TABLES.bank.name).select('*').order(TABLES.bank.order, { ascending: true }),
        ]);
        if (methods.error) throw methods.error;
        if (banks.error) throw banks.error;

        return NextResponse.json(
            {
                methods: ((methods.data ?? []) as PaymentMethodRecord[]).filter((m) => !isPaypal(m)),
                banks: (banks.data ?? []) as BankAccountRecord[],
                cardGateway: {
                    configured: isN1coConfigured(),
                    enabledByEnv: process.env.NEXT_PUBLIC_ENABLE_N1CO === 'true',
                    env: getN1coConfig().env,
                },
            },
            { headers: { 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        console.error('[admin/settings/bancos GET]', error);
        return NextResponse.json({ error: 'No se pudieron cargar los pagos y las cuentas' }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const { type, action, data } = await req.json();
        const table = TABLES[type as SettingType];
        if (!table || !data) return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });

        const user = await getAdminUser();
        if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });

        const supabase = createAdminClient();
        let before: Row | null = null;
        let after: Row | null = null;

        /** Lee la fila como está ahora, para registrar qué cambió. */
        const readRow = async (row: { id?: string; code?: string; slug?: string }) => {
            const [column, value] = isUuid(row.id) ? ['id', row.id] : [table.altKey, row.code || row.slug || row.id];
            const { data: current, error } = await supabase.from(table.name).select('*').eq(column as string, value as string).maybeSingle();
            if (error) throw error;
            return current as Row | null;
        };

        /** Actualiza por id y, si la fila no tiene uno, por code/slug. Falla si no encuentra la fila. */
        const updateRow = async (row: { id?: string; code?: string; slug?: string }, values: Row) => {
            const [column, value] = isUuid(row.id) ? ['id', row.id] : [table.altKey, row.code || row.slug || row.id];
            const { data: updated, error } = await supabase.from(table.name).update(values).eq(column as string, value as string).select('id');
            if (error) throw error;
            if (!updated?.length) throw new Error(`No existe la fila ${value} en ${table.name}`);
        };

        if (action === 'toggle') {
            before = await readRow(data);
            after = type === 'bank' ? { activo: data.activo } : { active: data.active, is_coming_soon: data.is_coming_soon };
            await updateRow(data, after);
        } else if (action === 'reorder' && Array.isArray(data)) {
            await Promise.all(data.map((item: Row) => updateRow(item, { [table.order]: item[table.order] })));
        } else if (action === 'save') {
            const record = type === 'bank' ? toBankRecord(data) : toMethodRecord(data);
            const required = type === 'bank' ? ['banco', 'titular', 'numero', 'tipo'] : ['name'];
            if (required.some((field) => !(record as Row)[field])) {
                return NextResponse.json({ error: 'Completa los campos obligatorios' }, { status: 400 });
            }
            after = record;
            if (data.id) {
                before = await readRow(data);
                await updateRow(data, record);
            } else {
                const { error } = await supabase.from(table.name).insert([record]);
                if (error) throw error;
            }
        } else if (action === 'delete') {
            const [column, value] = isUuid(data.id) ? ['id', data.id] : [table.altKey, data[table.altKey]];
            if (!value) return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
            const { data: removed, error } = await supabase.from(table.name).delete().eq(column, value).select('*');
            if (error) throw error;
            before = (removed?.[0] as Row | undefined) ?? null;
        } else {
            return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
        }

        revalidatePaymentPages();

        const change = before || after ? describePaymentSettingChange(type as SettingType, before, after) : null;
        const record = change ? await recordPaymentSettingsChange(user.email ?? user.id, change) : null;
        return NextResponse.json({ success: true, ...record });
    } catch (error) {
        console.error('[admin/settings/bancos POST]', error);
        return NextResponse.json({ error: 'No se pudo guardar el cambio' }, { status: 500 });
    }
}
