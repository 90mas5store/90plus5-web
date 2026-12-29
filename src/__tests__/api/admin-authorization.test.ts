import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetUser = vi.fn();
const mockRpc = vi.fn();
const mockFrom = vi.fn();
const mockCreateAdminClient = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
    createClient: async () => ({ auth: { getUser: mockGetUser }, rpc: mockRpc, from: mockFrom }),
}));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => mockCreateAdminClient() }));
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: vi.fn(), revalidatePath: vi.fn() }));

import * as actions from '@/app/admin/actions';
import * as discounts from '@/app/admin/discount-actions';
import * as quickSale from '@/app/admin/quick-sale-actions';
import * as activity from '@/app/admin/activity-actions';
import { POST as postInvite } from '@/app/api/admin/invite/route';
import { getAdminUser } from '@/lib/auth/getAdminUser';
import { GET as topBuyers } from '@/app/api/admin/reports/top-buyers/route';
import { GET as bestSellers } from '@/app/api/admin/reports/best-sellers/route';
import { GET as ordersReport } from '@/app/api/admin/reports/orders/route';
import { GET as accounting } from '@/app/api/admin/reports/accounting/route';
import { GET as shares } from '@/app/api/admin/reports/shares/route';
import { GET as getBanks, POST as postBanks } from '@/app/api/admin/settings/bancos/route';
import { GET as getPolicy, POST as postPolicy } from '@/app/api/admin/settings/order-policy/route';
import { GET as getSocial, POST as postSocial } from '@/app/api/admin/settings/social/route';
import { GET as getAlerts, POST as postAlerts } from '@/app/api/admin/settings/customer-alerts/route';
import { GET as getMonthly } from '@/app/api/admin/analytics/monthly/route';
import { GET as getHelp, POST as postHelp, PUT as putIdentity } from '@/app/api/admin/settings/help/route';
import { GET as getTexts, PATCH as patchTexts, POST as postTexts } from '@/app/api/admin/catalog/texts/route';
import { GET as getRanking, POST as postRanking } from '@/app/api/admin/catalog/ranking/route';
import { DELETE as undoPhoto, GET as getPhotos, PATCH as patchPhoto, POST as postPhoto } from '@/app/api/admin/catalog/photos/route';
import { POST as postCutout } from '@/app/api/admin/images/cutout/route';
import { POST as postMatchday } from '@/app/api/admin/matchday-config/route';
import { GET as trackOrder } from '@/app/api/orders/track/route';

const ID = '11111111-1111-4111-8111-111111111111';
const USER = { id: 'u1', email: 'cliente@example.com' };

const payment = { amount: 100, method: 'Transferencia', bank: 'Banco', reference: 'REF123', date: '2030-01-01' };
const discount = { code: 'PRUEBA10', discount_pct: 10, category_ids: [], league_ids: [], team_ids: [] };

const serverActions: [string, () => Promise<unknown>][] = [
    ['updateOrderStatus', () => actions.updateOrderStatus(ID, 'processing')],
    ['updatePaymentStatus', () => actions.updatePaymentStatus(ID, 'verified')],
    ['revalidateConfig', () => actions.revalidateConfig()],
    ['revalidateProduct', () => actions.revalidateProduct('slug')],
    ['recordOrderPaymentAction', () => actions.recordOrderPaymentAction(ID, payment)],
    ['registerPaymentAction', () => actions.registerPaymentAction(ID, { newStatus: 'deposit_paid', payment })],
    ['rejectPaymentAction', () => actions.rejectPaymentAction(ID)],
    ['updateOrderItemPriceAction', () => actions.updateOrderItemPriceAction({ orderId: ID, orderItemId: ID, unitPrice: 1 })],
    ['updateOrderShippingCostAction', () => actions.updateOrderShippingCostAction({ orderId: ID, shippingCost: 1 })],
    ['setProductTrending', () => actions.setProductTrending(ID, 2)],
    ['revalidateBannersAction', () => actions.revalidateBannersAction()],
    ['syncFeaturedOrderAction', () => actions.syncFeaturedOrderAction({ isFeatured: false })],
    ['setOrderArchivedAction', () => actions.setOrderArchivedAction(ID, true)],
    ['deleteProductPermanentlyAction', () => actions.deleteProductPermanentlyAction(ID)],
    ['recordAdminActivityAction', () => activity.recordAdminActivityAction('CREATE_SPECIAL_BANNER', {})],
    ['createDiscountCode', () => discounts.createDiscountCode(discount)],
    ['updateDiscountCode', () => discounts.updateDiscountCode(ID, {})],
    ['toggleDiscountCode', () => discounts.toggleDiscountCode(ID, true)],
    ['deleteDiscountCode', () => discounts.deleteDiscountCode(ID)],
    ['sendVipCouponEmail', () => discounts.sendVipCouponEmail({ customerName: 'x', customerEmail: 'x@example.com', couponCode: 'X', discountPct: 1, totalJerseys: 1 })],
    ['searchQuickSaleCatalogAction', () => quickSale.searchQuickSaleCatalogAction('madrid')],
    ['createQuickSaleAction', () => quickSale.createQuickSaleAction({
        salesChannel: 'whatsapp',
        deliveryStatus: 'completed',
        saleDate: '2030-01-01',
        customer: { name: 'Cliente' },
        shipping: { cost: 0 },
        items: [{ item_label: 'Camiseta', quantity: 1, unit_price: 100 }],
        payment: { amount: 100, method: 'Efectivo' },
    })],
];

const url = 'http://localhost:3000/api/admin/x?startDate=2030-01-01&endDate=2030-01-31';
const post = () => new Request(url, { method: 'POST', body: JSON.stringify({ type: 'bank', action: 'save', data: {}, teamId: ID }) });
const routes: [string, () => Promise<Response>][] = [
    ['settings/order-policy GET', () => getPolicy()],
    ['settings/order-policy POST', () => postPolicy(post())],
    ['settings/social GET', () => getSocial()],
    ['settings/social POST', () => postSocial(post())],
    ['settings/customer-alerts GET', () => getAlerts()],
    ['settings/customer-alerts POST', () => postAlerts(post())],
    ['analytics/monthly GET', () => getMonthly()],
    ['settings/help GET', () => getHelp()],
    ['settings/help POST', () => postHelp(post())],
    ['settings/help PUT', () => putIdentity(post())],
    ['catalog/texts GET', () => getTexts()],
    ['catalog/texts POST', () => postTexts(post())],
    ['catalog/texts PATCH', () => patchTexts(post())],
    ['catalog/photos GET', () => getPhotos(post())],
    ['catalog/photos POST', () => postPhoto(post())],
    ['catalog/photos PATCH', () => patchPhoto(post())],
    ['catalog/photos DELETE', () => undoPhoto(post())],
    ['catalog/ranking GET', () => getRanking()],
    ['catalog/ranking POST', () => postRanking(post())],
    ['reports/top-buyers', () => topBuyers(new NextRequest(url))],
    ['reports/best-sellers', () => bestSellers(new NextRequest(url))],
    ['reports/orders', () => ordersReport(new NextRequest(url))],
    ['reports/accounting', () => accounting(new NextRequest(url))],
    ['reports/shares', () => shares(new NextRequest(url))],
    ['settings/bancos GET', () => getBanks()],
    ['settings/bancos POST', () => postBanks(post())],
    ['matchday-config POST', () => postMatchday(post())],
    ['images/cutout POST', () => postCutout(post())],
];

/** Error de una action, tanto si lanza como si devuelve { success: false, error }. */
async function errorOf(run: () => Promise<unknown>): Promise<string | undefined> {
    try {
        return ((await run()) as { error?: string } | undefined)?.error;
    } catch (err) {
        return (err as Error).message;
    }
}

describe('Autorización del admin: una sesión sin is_admin no basta', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGetUser.mockResolvedValue({ data: { user: USER }, error: null });
        mockRpc.mockResolvedValue({ data: false, error: null });
    });

    it.each(serverActions)('action %s rechaza y no toca la base', async (_name, run) => {
        expect(await errorOf(run)).toMatch(/^(Unauthorized|No autorizado)$/);
        expect(mockCreateAdminClient).not.toHaveBeenCalled();
        expect(mockFrom).not.toHaveBeenCalled();
    });

    it('toda action exportada está cubierta', () => {
        const covered = new Set(serverActions.map(([name]) => name));
        const exported = [actions, discounts, quickSale, activity].flatMap((m) => Object.keys(m));
        expect(exported.filter((name) => !covered.has(name))).toEqual([]);
    });

    it.each(routes)('ruta %s responde 403', async (_name, run) => {
        expect((await run()).status).toBe(403);
        expect(mockCreateAdminClient).not.toHaveBeenCalled();
        expect(mockFrom).not.toHaveBeenCalled();
    });

    it('invitar administradores se rechaza sin is_admin', async () => {
        expect((await postInvite(post())).status).toBe(401);
        expect(mockCreateAdminClient).not.toHaveBeenCalled();
    });

    it('getAdminUser solo devuelve al usuario cuando is_admin es true', async () => {
        expect(await getAdminUser()).toBeNull();
        mockRpc.mockResolvedValue({ data: null, error: { message: 'fallo' } });
        expect(await getAdminUser()).toBeNull();
        mockRpc.mockResolvedValue({ data: true, error: null });
        expect(await getAdminUser()).toEqual(USER);
        mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
        expect(await getAdminUser()).toBeNull();
    });

    it('rastreo rechaza prefijos de menos de 8 caracteres', async () => {
        const res = await trackOrder(new NextRequest('http://localhost:3000/api/orders/track?id=a0ee'));
        expect(res.status).toBe(400);
    });
});
