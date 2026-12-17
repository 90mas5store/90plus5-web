'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { quickSaleSchema, type QuickSaleInput } from '@/lib/validations';
import { resolveDbPaymentType } from '@/lib/payments/paymentType';
import { computeQuickSaleTotals, resolveSaleTimestamp } from '@/lib/sales/quickSale';
import { getSalesChannelLabel, QUICK_SALE_DELIVERY_STATUSES } from '@/lib/config/salesChannels';

/* ───────────────────────── Búsqueda en catálogo ───────────────────────── */

export interface QuickSaleCatalogSize {
    id: string;
    label: string;
    additionalCost: number;
}

export interface QuickSaleCatalogVariant {
    id: string;
    version: string;
    price: number;
    cost: number | null;
    sizes: QuickSaleCatalogSize[];
}

export interface QuickSaleCatalogProduct {
    id: string;
    name: string;
    teamName: string | null;
    imageUrl: string | null;
    variants: QuickSaleCatalogVariant[];
}

type RawSize = { id: string; label: string; sort_order: number | null; additional_cost: number | null } | null;
type RawVariantSize = { active: boolean | null; sizes: RawSize | RawSize[] };
type RawVariant = {
    id: string;
    version: string | null;
    price: number | null;
    cost: number | null;
    active: boolean | null;
    variant_sizes: RawVariantSize[] | null;
};
type RawProduct = {
    id: string;
    name: string;
    image_url: string | null;
    teams: { name: string | null } | { name: string | null }[] | null;
    product_variants: RawVariant[] | null;
};

const one = <T,>(rel: T | T[] | null | undefined): T | null => (Array.isArray(rel) ? rel[0] ?? null : rel ?? null);

async function requireAdminUser() {
    const authClient = await createClient();
    const { data: { user }, error } = await authClient.auth.getUser();
    if (error || !user) return null;
    return user;
}

export async function searchQuickSaleCatalogAction(term: string): Promise<{
    success: boolean;
    products: QuickSaleCatalogProduct[];
    error?: string;
}> {
    try {
        const user = await requireAdminUser();
        if (!user) return { success: false, products: [], error: 'Unauthorized' };

        const clean = (term || '').replace(/[%_,().]/g, ' ').trim().slice(0, 60);
        if (clean.length < 2) return { success: true, products: [] };

        const supabase = createAdminClient();
        const pattern = `%${clean.split(/\s+/).join('%')}%`;

        const { data, error } = await supabase
            .from('products')
            .select(`
                id, name, image_url,
                teams (name),
                product_variants (
                    id, version, price, cost, active,
                    variant_sizes ( active, sizes ( id, label, sort_order, additional_cost ) )
                )
            `)
            .is('deleted_at', null)
            .or(`name.ilike.${pattern},search_text.ilike.${pattern}`)
            .order('featured', { ascending: false })
            .limit(12);

        if (error) return { success: false, products: [], error: error.message };

        const products: QuickSaleCatalogProduct[] = ((data || []) as unknown as RawProduct[]).map((p) => ({
            id: p.id,
            name: p.name,
            teamName: one(p.teams)?.name ?? null,
            imageUrl: p.image_url,
            variants: (p.product_variants || [])
                .filter((v) => v.active !== false)
                .map((v) => ({
                    id: v.id,
                    version: v.version || 'Estándar',
                    price: Number(v.price) || 0,
                    cost: v.cost == null ? null : Number(v.cost),
                    sizes: (v.variant_sizes || [])
                        .filter((vs) => vs.active !== false)
                        .map((vs) => one(vs.sizes))
                        .filter((s): s is NonNullable<RawSize> => Boolean(s))
                        .sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
                        .map((s) => ({ id: s.id, label: s.label, additionalCost: Number(s.additional_cost) || 0 })),
                })),
        }));

        return { success: true, products };
    } catch (err) {
        return { success: false, products: [], error: err instanceof Error ? err.message : String(err) };
    }
}

/* ───────────────────────── Registro de la venta ───────────────────────── */

export async function createQuickSaleAction(input: QuickSaleInput): Promise<{
    success: boolean;
    orderId?: string;
    orderRef?: string;
    error?: string;
}> {
    try {
        const parsed = quickSaleSchema.safeParse(input);
        if (!parsed.success) {
            return { success: false, error: parsed.error.issues.map((i) => i.message).join(' | ') };
        }
        const sale = parsed.data;

        const user = await requireAdminUser();
        if (!user) return { success: false, error: 'Unauthorized' };

        const supabase = createAdminClient();

        // 1. Validar productos del catálogo y completar costos faltantes desde la variante
        const variantIds = [...new Set(sale.items.map((i) => i.variant_id).filter(Boolean))] as string[];
        const variantCostMap = new Map<string, number | null>();
        if (variantIds.length > 0) {
            const { data: variants, error: vErr } = await supabase
                .from('product_variants')
                .select('id, cost')
                .in('id', variantIds);
            if (vErr) return { success: false, error: 'Error validando productos: ' + vErr.message };
            for (const v of variants || []) variantCostMap.set(v.id, v.cost == null ? null : Number(v.cost));
        }

        const items = sale.items.map((i) => ({
            ...i,
            unit_cost: i.unit_cost ?? (i.variant_id ? variantCostMap.get(i.variant_id) ?? null : null),
        }));

        const totals = computeQuickSaleTotals({
            lines: items.map((i) => ({ label: '', quantity: i.quantity, unitPrice: i.unit_price, unitCost: i.unit_cost })),
            discount: sale.discountAmount,
            shipping: sale.shipping.cost,
            paid: sale.payment.amount,
        });

        if (totals.total <= 0) return { success: false, error: 'El total de la venta debe ser mayor a 0' };
        if (sale.payment.amount > totals.total + 0.01) {
            return { success: false, error: 'El monto pagado no puede ser mayor al total de la venta' };
        }

        const createdAt = resolveSaleTimestamp(sale.saleDate);
        const email = sale.customer.email ? sale.customer.email.toLowerCase() : null;
        const phone = sale.customer.phone || null;

        // 2. Vincular o crear cliente (por correo o teléfono)
        let customerId: string | null = null;
        try {
            if (email || phone) {
                let query = supabase.from('customers').select('id').limit(1);
                query = email ? query.eq('email', email) : query.eq('phone', phone as string);
                const { data: existing } = await query.maybeSingle();
                if (existing?.id) {
                    customerId = existing.id;
                } else {
                    const { data: created } = await supabase
                        .from('customers')
                        .insert({ full_name: sale.customer.name, email, phone, city: sale.shipping.municipality || null })
                        .select('id')
                        .single();
                    customerId = created?.id ?? null;
                }
            }
        } catch (custErr) {
            console.warn('[quick-sale] No se pudo vincular cliente:', custErr);
        }

        // 3. Crear pedido
        const { data: order, error: orderErr } = await supabase
            .from('orders')
            .insert({
                created_at: createdAt,
                status: sale.deliveryStatus,
                sales_channel: sale.salesChannel,
                fulfillment_type: 'inmediata',
                customer_id: customerId,
                customer_name: sale.customer.name,
                customer_email: email,
                customer_phone: phone,
                shipping_department: sale.shipping.department || null,
                shipping_municipality: sale.shipping.municipality || null,
                shipping_address: sale.shipping.address || null,
                payment_method: sale.payment.method,
                subtotal: totals.subtotal,
                discount_amount: totals.discount,
                total_amount: totals.total,
                deposit_amount: totals.total,
            })
            .select('id')
            .single();

        if (orderErr || !order) {
            return { success: false, error: 'Error al crear la venta: ' + (orderErr?.message || 'sin respuesta') };
        }

        const orderId: string = order.id;
        const orderRef = orderId.slice(0, 8).toUpperCase();

        // 4. Artículos (si falla, revertir el pedido para no dejar ventas incompletas)
        const { error: itemsErr } = await supabase.from('order_items').insert(
            items.map((i) => ({
                order_id: orderId,
                product_id: i.product_id || null,
                variant_id: i.variant_id || null,
                size_id: i.size_id || null,
                item_label: i.item_label || null,
                quantity: i.quantity,
                unit_price: i.unit_price,
                unit_cost: i.unit_cost,
                personalization_type: 'none',
                created_at: createdAt,
            }))
        );

        if (itemsErr) {
            await supabase.from('orders').delete().eq('id', orderId);
            return { success: false, error: 'Error al guardar artículos: ' + itemsErr.message };
        }

        // 5. Pago verificado (si se cobró algo)
        if (sale.payment.amount > 0) {
            const noteParts = [
                sale.payment.bank ? `Banco: ${sale.payment.bank}` : null,
                sale.payment.reference ? `Ref: ${sale.payment.reference}` : null,
                `Fecha: ${sale.saleDate}`,
                `Venta ${getSalesChannelLabel(sale.salesChannel)}`,
            ].filter(Boolean);

            const { error: payErr } = await supabase.from('payments').insert({
                order_id: orderId,
                amount: totals.paid,
                type: resolveDbPaymentType({ isFullSettlement: totals.remaining <= 0.01 }),
                status: 'verified',
                provider: 'Venta directa',
                method: sale.payment.method,
                notes: noteParts.join(' | '),
                verified_at: createdAt,
                verified_by: user.id,
                created_at: createdAt,
            });

            if (payErr) {
                await supabase.from('order_items').delete().eq('order_id', orderId);
                await supabase.from('orders').delete().eq('id', orderId);
                return { success: false, error: 'Error al registrar el pago: ' + payErr.message };
            }
        }

        // 6. Auditoría (no crítico)
        try {
            await supabase.from('order_status_history').insert({
                order_id: orderId,
                old_status: null,
                new_status: sale.deliveryStatus,
                changed_by: user.id,
            });
            await supabase.from('order_notes').insert({
                order_id: orderId,
                admin_email: user.email || 'Admin',
                note: [`⚡ Venta rápida · ${getSalesChannelLabel(sale.salesChannel)} · Entrega inmediata`, sale.note || null]
                    .filter(Boolean)
                    .join(' | '),
            });
        } catch (auditErr) {
            console.warn('[quick-sale] Auditoría no registrada:', auditErr);
        }

        // 7. Correo de confirmación al cliente si tiene email
        if (email && sale.notifyByEmail && totals.paid > 0) {
            try {
                const { sendPaymentReceivedEmail } = await import('@/lib/email');
                const statusLabel =
                    QUICK_SALE_DELIVERY_STATUSES.find((s) => s.value === sale.deliveryStatus)?.label || sale.deliveryStatus;
                await sendPaymentReceivedEmail({
                    customerName: sale.customer.name,
                    customerEmail: email,
                    orderId,
                    amountPaid: totals.paid,
                    totalAmount: totals.total,
                    totalPaid: totals.paid,
                    remainingBalance: totals.remaining,
                    currentStatusLabel: statusLabel,
                    paymentMethod: sale.payment.bank ? `${sale.payment.method} (${sale.payment.bank})` : sale.payment.method,
                    paymentReference: sale.payment.reference || undefined,
                });
            } catch (emailErr) {
                console.warn('[quick-sale] Error enviando correo:', emailErr);
            }
        }

        revalidatePath('/admin/orders');
        revalidatePath('/admin/contabilidad');
        revalidatePath('/admin/analiticas');
        revalidatePath('/admin');

        return { success: true, orderId, orderRef };
    } catch (err) {
        console.error('[quick-sale] Error:', err);
        return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
}
