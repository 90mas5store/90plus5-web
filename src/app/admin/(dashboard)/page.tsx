import HomeScreen from '@/components/admin/dashboard/HomeScreen';
import { getStartOfDayInStoreTz } from '@/lib/analytics/timezone';
import { countOrdersByStage } from '@/lib/orders/stageCounts.server';
import { createClient } from '@/lib/supabase/server';

export const revalidate = 60;

const RECENT_ORDERS = 8;

export default async function AdminHomePage() {
    const supabase = await createClient();
    const startOfDay = getStartOfDayInStoreTz(new Date());

    const [today, counts, recent] = await Promise.all([
        supabase.from('orders').select('total_amount').is('archived_at', null).gte('created_at', startOfDay.toISOString()).not('status', 'in', '(cancelled,Cancelled)'),
        countOrdersByStage(supabase),
        supabase
            .from('orders')
            .select('id, customer_name, customer_phone, shipping_municipality, shipping_department, status, total_amount, created_at, sales_channel, fulfillment_type')
            .is('archived_at', null)
            .order('created_at', { ascending: false })
            .limit(RECENT_ORDERS),
    ]);
    if (today.error || recent.error) throw new Error('No se pudieron leer los pedidos');

    const sales = today.data.reduce((sum, { total_amount }) => sum + (Number(total_amount) || 0), 0);
    return <HomeScreen counts={counts} today={{ orders: today.data.length, sales }} recent={recent.data} />;
}
