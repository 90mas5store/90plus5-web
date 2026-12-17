import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// 🛡️ A6 FIX: Sanitizar valores para prevenir inyección CSV/Excel
// Valores que empiezan con =, +, -, @ pueden ejecutar fórmulas en Excel/Sheets
function sanitizeCsvValue(value: unknown): string {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
        return `'${str}`; // Prefixar con apóstrofe para evitar interpretación como fórmula
    }
    return str;
}

// Sanitizar un objeto completo recursivamente
function sanitizeOrderForExport(order: Record<string, unknown>): Record<string, unknown> {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(order)) {
        if (typeof value === 'string') {
            sanitized[key] = sanitizeCsvValue(value);
        } else if (Array.isArray(value)) {
            sanitized[key] = value.map(item =>
                typeof item === 'object' && item !== null
                    ? sanitizeOrderForExport(item as Record<string, unknown>)
                    : sanitizeCsvValue(item)
            );
        } else if (typeof value === 'object' && value !== null) {
            sanitized[key] = sanitizeOrderForExport(value as Record<string, unknown>);
        } else {
            sanitized[key] = value;
        }
    }
    return sanitized;
}

export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient()

        // 🔐 Verificar autenticación
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
        }

        // Obtener parámetros de la URL
        const searchParams = request.nextUrl.searchParams
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        const status = searchParams.get('status')

        if (!startDate || !endDate) {
            return NextResponse.json({ error: 'Fechas requeridas' }, { status: 400 })
        }

        // Ajustar endDate para incluir todo el día
        const endDateAdjusted = new Date(endDate)
        endDateAdjusted.setHours(23, 59, 59, 999)

        const endIso = endDateAdjusted.toISOString();
        const selectFields = `
            id,
            created_at,
            customer_name,
            customer_email,
            customer_phone,
            status,
            total_amount,
            order_items (
                quantity,
                unit_price,
                personalization_type,
                custom_name,
                custom_number,
                products (name, season, teams (name), brands (name)),
                product_variants (version),
                sizes (label),
                patches (name),
                players (name, number)
            )
        `;

        const buildQuery = (excludeImmediate: boolean) => {
            let q = supabase
                .from('orders')
                .select(selectFields)
                .gte('created_at', startDate)
                .lte('created_at', endIso);

            // Las ventas de entrega inmediata no van a producción en fábrica
            if (excludeImmediate) {
                q = q.neq('fulfillment_type', 'inmediata');
            }
            if (status && status !== 'all') {
                q = q.in('status', status.split(','));
            }
            return q.order('created_at', { ascending: false });
        };

        let { data: orders, error } = await buildQuery(true);
        if (error && (error.code === '42703' || error.message?.includes('does not exist'))) {
            const fallback = await buildQuery(false);
            orders = fallback.data;
            error = fallback.error;
        }

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        // 🛡️ A6 FIX: Sanitizar datos antes de enviarlos (protege contra CSV injection)
        const sanitizedOrders = (orders || []).map(order =>
            sanitizeOrderForExport(order as Record<string, unknown>)
        );

        // Devolver datos JSON puros (sanitizados)
        return NextResponse.json(sanitizedOrders)

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Error interno';
        return NextResponse.json({ error: errorMessage }, { status: 500 })
    }
}
