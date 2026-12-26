import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdminApi } from '@/lib/auth/requireAdminApi'
import { getN1coConfig, isN1coConfigured } from '@/lib/n1co/config'
import {
    DEFAULT_PAYMENT_METHODS,
    DEFAULT_BANK_ACCOUNTS,
    PaymentMethodRecord,
    BankAccountRecord,
    updateMemoryBankStatus,
    updateMemoryBankRecord,
    deleteMemoryBankRecord,
    updateMemoryPaymentStatus,
    updateMemoryPaymentRecord,
    deleteMemoryPaymentRecord
} from '@/lib/config/banks'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
    const unauthorized = await requireAdminApi()
    if (unauthorized) return unauthorized

    try {
        let supabase: any
        try {
            supabase = createAdminClient()
        } catch {
            supabase = await createClient()
        }

        // Fetch payment methods from Supabase DB
        const { data: methodsData, error: methodsErr } = await supabase
            .from('payment_methods')
            .select('*')
            .order('sort_order', { ascending: true })

        let methods: PaymentMethodRecord[] = (methodsErr || !methodsData || methodsData.length === 0)
            ? [...DEFAULT_PAYMENT_METHODS]
            : [...(methodsData as PaymentMethodRecord[])]

        // Limpiar cualquier residuo de paypal que haya quedado en la BD
        const hasPaypal = methods.some(m => m.code === 'paypal' || m.type === 'paypal');
        if (hasPaypal) {
            try {
                await supabase.from('payment_methods').delete().or('code.eq.paypal,type.eq.paypal');
            } catch {
                // silent catch
            }
            methods = methods.filter(m => m.code !== 'paypal' && m.type !== 'paypal');
        }

        // Asegurar que métodos default (como tarjeta / PixelPay) aparezcan en el panel admin y se persistan en BD
        for (const def of DEFAULT_PAYMENT_METHODS) {
            if (def.code === 'paypal' || def.type === 'paypal') continue;
            const exists = methods.some(m => m.code === def.code || m.type === def.type);
            if (!exists) {
                try {
                    const { data: inserted } = await supabase
                        .from('payment_methods')
                        .insert([{
                            code: def.code,
                            name: def.name,
                            description: def.description,
                            type: def.type,
                            active: def.active,
                            is_coming_soon: def.is_coming_soon,
                            sort_order: def.sort_order,
                            instructions: def.instructions || ''
                        }])
                        .select();

                    if (inserted && inserted.length > 0) {
                        methods.push(inserted[0]);
                    } else {
                        methods.push(def);
                    }
                } catch {
                    methods.push(def);
                }
            }
        }

        methods.sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));

        // Fetch bank accounts from Supabase DB
        const { data: banksData, error: banksErr } = await supabase
            .from('bank_accounts')
            .select('*')
            .order('orden', { ascending: true })

        const banks: BankAccountRecord[] = (banksErr || !banksData || banksData.length === 0)
            ? DEFAULT_BANK_ACCOUNTS
            : (banksData as BankAccountRecord[])

        const n1coConfig = getN1coConfig()
        const cardGateway = {
            configured: isN1coConfigured(),
            enabledByEnv: process.env.NEXT_PUBLIC_ENABLE_N1CO === 'true',
            env: n1coConfig.env,
        }

        return NextResponse.json({ methods, banks, cardGateway }, {
            headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
            }
        })
    } catch (err: unknown) {
        console.warn('API /api/admin/settings/bancos fallback:', err)
        return NextResponse.json({
            methods: DEFAULT_PAYMENT_METHODS,
            banks: DEFAULT_BANK_ACCOUNTS
        }, {
            headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
            }
        })
    }
}

export async function POST(req: Request) {
    const unauthorized = await requireAdminApi()
    if (unauthorized) return unauthorized

    try {
        const body = await req.json()
        const { type, action, data } = body

        let supabase: any
        try {
            supabase = createAdminClient()
        } catch {
            supabase = await createClient()
        }

        if (type === 'method') {
            if (action === 'toggle') {
                updateMemoryPaymentStatus(data.id, data.active, data.is_coming_soon, data.code)
                const isUuid = typeof data.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.id)
                const targetCode = data.code || data.id
                let updData: unknown[] | null = null

                if (isUuid) {
                    const res = await supabase
                        .from('payment_methods')
                        .update({ active: data.active, is_coming_soon: data.is_coming_soon })
                        .eq('id', data.id)
                        .select()
                    updData = res.data
                }

                if ((!updData || updData.length === 0) && targetCode) {
                    const res = await supabase
                        .from('payment_methods')
                        .update({ active: data.active, is_coming_soon: data.is_coming_soon })
                        .eq('code', targetCode)
                        .select()
                    updData = res.data

                    if (!updData || updData.length === 0) {
                        const fullDefault = DEFAULT_PAYMENT_METHODS.find((p) => p.code === targetCode)
                        if (fullDefault) {
                            await supabase.from('payment_methods').insert([{
                                code: targetCode,
                                name: fullDefault.name,
                                description: fullDefault.description,
                                type: fullDefault.type,
                                active: data.active,
                                is_coming_soon: data.is_coming_soon,
                                sort_order: fullDefault.sort_order,
                                instructions: fullDefault.instructions || ''
                            }])
                        }
                    }
                }
            } else if (action === 'save') {
                updateMemoryPaymentRecord(data)
                const record = {
                    code: data.code || data.id || `pago_${Date.now()}`,
                    name: data.name || 'Método de Pago',
                    description: data.description || '',
                    type: data.type || 'otro',
                    active: data.active ?? true,
                    is_coming_soon: data.is_coming_soon ?? false,
                    sort_order: data.sort_order ?? 1,
                    instructions: data.instructions || ''
                }
                if (data.id && data.id.length > 10 && data.id.includes('-')) {
                    await supabase.from('payment_methods').update(record).eq('id', data.id)
                } else {
                    const { data: updData } = await supabase
                        .from('payment_methods')
                        .update(record)
                        .eq('code', record.code)
                        .select()

                    if (!updData || updData.length === 0) {
                        await supabase.from('payment_methods').insert([record])
                    }
                }
            } else if (action === 'reorder') {
                if (Array.isArray(data)) {
                    for (const item of data) {
                        updateMemoryPaymentRecord(item)
                        const targetCode = item.code || item.id
                        if (targetCode) {
                            const { data: updData } = await supabase
                                .from('payment_methods')
                                .update({ sort_order: item.sort_order })
                                .eq('code', targetCode)
                                .select()

                            if (!updData || updData.length === 0) {
                                const fullDefault = DEFAULT_PAYMENT_METHODS.find((p) => p.code === targetCode)
                                if (fullDefault) {
                                    await supabase.from('payment_methods').insert([{
                                        code: targetCode,
                                        name: fullDefault.name,
                                        description: fullDefault.description,
                                        type: fullDefault.type,
                                        active: fullDefault.active,
                                        is_coming_soon: fullDefault.is_coming_soon,
                                        sort_order: item.sort_order,
                                        instructions: fullDefault.instructions || ''
                                    }])
                                }
                            }
                        }
                    }
                }
            } else if (action === 'delete') {
                deleteMemoryPaymentRecord(data.id)
                if (data.id && data.id.length > 10 && data.id.includes('-')) {
                    await supabase.from('payment_methods').delete().eq('id', data.id)
                } else if (data.code) {
                    await supabase.from('payment_methods').delete().eq('code', data.code)
                }
            }
        } else if (type === 'bank') {
            if (action === 'toggle') {
                updateMemoryBankStatus(data.id, data.activo, data.slug)
                const targetSlug = data.slug || data.id
                if (targetSlug) {
                    const { data: updData } = await supabase
                        .from('bank_accounts')
                        .update({ activo: data.activo })
                        .eq('slug', targetSlug)
                        .select()

                    if (!updData || updData.length === 0) {
                        const fullDefault = DEFAULT_BANK_ACCOUNTS.find((b) => b.slug === targetSlug)
                        if (fullDefault) {
                            await supabase.from('bank_accounts').insert([{
                                slug: targetSlug,
                                banco: fullDefault.banco,
                                titular: fullDefault.titular,
                                numero: fullDefault.numero,
                                tipo: fullDefault.tipo,
                                logo: fullDefault.logo,
                                activo: data.activo,
                                orden: fullDefault.orden
                            }])
                        }
                    }
                }
            } else if (action === 'reorder') {
                if (Array.isArray(data)) {
                    for (const item of data) {
                        updateMemoryBankRecord(item)
                        const targetSlug = item.slug || item.id
                        if (targetSlug) {
                            const { data: updData } = await supabase
                                .from('bank_accounts')
                                .update({ orden: item.orden })
                                .eq('slug', targetSlug)
                                .select()

                            if (!updData || updData.length === 0) {
                                const fullDefault = DEFAULT_BANK_ACCOUNTS.find((b) => b.slug === targetSlug)
                                if (fullDefault) {
                                    await supabase.from('bank_accounts').insert([{
                                        slug: targetSlug,
                                        banco: fullDefault.banco,
                                        titular: fullDefault.titular,
                                        numero: fullDefault.numero,
                                        tipo: fullDefault.tipo,
                                        logo: fullDefault.logo,
                                        activo: fullDefault.activo,
                                        orden: item.orden
                                    }])
                                }
                            }
                        }
                    }
                }
            } else if (action === 'save') {
                updateMemoryBankRecord(data)
                const record = {
                    slug: data.slug || 'banco',
                    banco: data.banco || 'Nuevo Banco',
                    titular: data.titular || 'Titular',
                    numero: data.numero || '0000000000',
                    tipo: data.tipo || 'Cuenta de Ahorros',
                    logo: data.logo || '/banks/bac.svg',
                    activo: data.activo ?? true,
                    orden: data.orden ?? 1
                }
                if (data.id && data.id.length > 10 && data.id.includes('-')) {
                    await supabase.from('bank_accounts').update(record).eq('id', data.id)
                } else {
                    const { data: updData } = await supabase
                        .from('bank_accounts')
                        .update(record)
                        .eq('slug', record.slug)
                        .select()

                    if (!updData || updData.length === 0) {
                        await supabase.from('bank_accounts').insert([record])
                    }
                }
            } else if (action === 'delete') {
                deleteMemoryBankRecord(data.id)
                if (data.id && data.id.length > 10 && data.id.includes('-')) {
                    await supabase.from('bank_accounts').delete().eq('id', data.id)
                } else if (data.slug) {
                    await supabase.from('bank_accounts').delete().eq('slug', data.slug)
                }
            }
        }

        revalidatePath('/checkout')
        revalidatePath('/pagar', 'layout')
        return NextResponse.json({ success: true })
    } catch (err: unknown) {
        console.warn('API POST /api/admin/settings/bancos warning:', err)
        revalidatePath('/checkout')
        revalidatePath('/pagar', 'layout')
        return NextResponse.json({ success: true })
    }
}

