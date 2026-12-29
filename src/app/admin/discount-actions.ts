'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { getAdminUser } from '@/lib/auth/getAdminUser'
import { revalidatePath } from 'next/cache'
import { discountCodeAdminSchema } from '@/lib/validations'
import { tryAdminLog } from '@/lib/audit/writeAdminLog'
import { ADMIN_LOG } from '@/lib/config/adminLog'
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone'

interface DiscountCodeData {
    code: string
    description?: string
    discount_pct: number
    category_ids: string[]
    league_ids: string[]
    team_ids: string[]
    max_uses?: number | null
    expires_at?: string | null
    active?: boolean
}

/** Los errores vuelven como resultado: los que se lanzan llegan al navegador sin su mensaje. */
type ActionResult = { success: true } | { success: false; error: string }

const DUPLICATE = '23505'

const fail = (error: { code?: string; message: string }): ActionResult => {
    console.error('[cupones]', error)
    return { success: false, error: error.code === DUPLICATE ? 'Ya existe un cupón con ese código' : 'No se pudo guardar el cupón' }
}

async function requireAdminUser() {
    const user = await getAdminUser()
    if (!user) throw new Error('Unauthorized')
    return user
}

const LOGGED_FIELDS = 'code, discount_pct, max_uses, expires_at, active'

const SHOWN: Record<string, (value: unknown) => string> = {
    Código: String,
    Descuento: (value) => `${value}%`,
    'Límite de usos': (value) => (value == null ? 'sin límite' : String(value)),
    Vence: (value) => (value ? formatDateKeyInStoreTz(String(value)) : 'nunca'),
    Activo: (value) => (value ? 'sí' : 'no'),
}
const COLUMNS = { Código: 'code', Descuento: 'discount_pct', 'Límite de usos': 'max_uses', Vence: 'expires_at', Activo: 'active' }

async function logDiscountChange(user: { id: string; email?: string }, before: Record<string, unknown> | null, after: Record<string, unknown>) {
    if (!before) return
    const changes = Object.entries(COLUMNS)
        .filter(([, column]) => column in after)
        .map(([label, column]) => ({ label, before: SHOWN[label](before[column]), after: SHOWN[label](after[column]) }))
        .filter((change) => change.before !== change.after)
    await tryAdminLog(user, ADMIN_LOG.discountUpdated, { subject: String(before.code), changes })
}

export async function createDiscountCode(data: DiscountCodeData): Promise<ActionResult> {
    const user = await requireAdminUser()
    const parsed = discountCodeAdminSchema.safeParse(data)
    if (parsed.success === false) return { success: false, error: parsed.error.issues[0].message }

    const validData = parsed.data
    const supabase = createAdminClient()

    const { error } = await supabase
        .from('discount_codes')
        .insert({
            code: validData.code,
            description: validData.description || null,
            discount_pct: validData.discount_pct,
            category_ids: validData.category_ids,
            league_ids: validData.league_ids,
            team_ids: validData.team_ids,
            max_uses: validData.max_uses ?? null,
            expires_at: validData.expires_at ?? null,
            active: validData.active ?? true,
            created_by: user.email ?? user.id,
        })

    if (error) return fail(error)
    await tryAdminLog(user, ADMIN_LOG.discountCreated, { subject: `${validData.code} · ${validData.discount_pct}%` })
    revalidatePath('/admin/descuentos')
    return { success: true }
}

export async function updateDiscountCode(id: string, changes: Partial<DiscountCodeData>): Promise<ActionResult> {
    const user = await requireAdminUser()
    const parsed = discountCodeAdminSchema.partial().safeParse(changes)
    if (parsed.success === false) return { success: false, error: parsed.error.issues[0].message }

    // Solo lo que se mandó: el esquema completa lo que falta con valores de cupón nuevo
    const data = Object.fromEntries(Object.entries(parsed.data).filter(([field]) => field in changes)) as Partial<DiscountCodeData>
    const supabase = createAdminClient()
    const { data: before } = await supabase.from('discount_codes').select(LOGGED_FIELDS).eq('id', id).maybeSingle()

    const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (data.code !== undefined) updatePayload.code = data.code
    if (data.description !== undefined) updatePayload.description = data.description || null
    if (data.discount_pct !== undefined) updatePayload.discount_pct = data.discount_pct
    if (data.category_ids !== undefined) updatePayload.category_ids = data.category_ids
    if (data.league_ids !== undefined) updatePayload.league_ids = data.league_ids
    if (data.team_ids !== undefined) updatePayload.team_ids = data.team_ids
    if (data.max_uses !== undefined) updatePayload.max_uses = data.max_uses ?? null
    if (data.expires_at !== undefined) updatePayload.expires_at = data.expires_at ?? null
    if (data.active !== undefined) updatePayload.active = data.active

    const { error } = await supabase
        .from('discount_codes')
        .update(updatePayload)
        .eq('id', id)

    if (error) return fail(error)
    await logDiscountChange(user, before, updatePayload)
    revalidatePath('/admin/descuentos')
    return { success: true }
}

export async function toggleDiscountCode(id: string, active: boolean): Promise<ActionResult> {
    const user = await requireAdminUser()
    const supabase = createAdminClient()
    const { data: before } = await supabase.from('discount_codes').select(LOGGED_FIELDS).eq('id', id).maybeSingle()

    const { error } = await supabase
        .from('discount_codes')
        .update({ active, updated_at: new Date().toISOString() })
        .eq('id', id)

    if (error) return fail(error)
    await logDiscountChange(user, before, { active })
    revalidatePath('/admin/descuentos')
    return { success: true }
}

export async function deleteDiscountCode(id: string): Promise<ActionResult> {
    const user = await requireAdminUser()
    const supabase = createAdminClient()

    const { data: removed, error } = await supabase
        .from('discount_codes')
        .delete()
        .eq('id', id)
        .select('code, discount_pct')
        .maybeSingle()

    if (error) return fail(error)
    if (removed) await tryAdminLog(user, ADMIN_LOG.discountDeleted, { subject: `${removed.code} · ${removed.discount_pct}%` })
    revalidatePath('/admin/descuentos')
    return { success: true }
}

export async function sendVipCouponEmail(data: {
    customerName: string
    customerEmail: string
    couponCode: string
    discountPct: number
    totalJerseys: number
}) {
    await requireAdminUser()
    const { sendVipRewardEmail } = await import('@/lib/email')
    return await sendVipRewardEmail(data)
}
