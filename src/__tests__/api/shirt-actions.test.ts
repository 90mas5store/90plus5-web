import { beforeEach, describe, expect, it, vi } from 'vitest';

const getAdminUser = vi.fn();
const rpc = vi.fn();
const writeAdminLog = vi.fn();
const sendEmail = vi.fn();

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/auth/getAdminUser', () => ({ getAdminUser: () => getAdminUser() }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc }) }));
vi.mock('@/lib/audit/writeAdminLog', () => ({ writeAdminLog: (...a: unknown[]) => writeAdminLog(...a) }));
vi.mock('@/lib/email', () => ({ sendOrderStatusUpdateEmail: (a: unknown) => sendEmail(a) }));

import { setItemsReceived } from '@/app/admin/shirt-actions';

const ID = '11111111-1111-4111-8111-111111111111';
const input = [{ id: ID, received: 1 }];

beforeEach(() => {
    vi.clearAllMocks();
    getAdminUser.mockResolvedValue({ id: 'admin-1', email: 'admin@example.com' });
    rpc.mockResolvedValue({ data: [], error: null });
    writeAdminLog.mockResolvedValue(undefined);
    sendEmail.mockResolvedValue({ success: true, data: { data: { id: 'x' }, error: null } });
});

describe('setItemsReceived', () => {
    it('no hace nada si no es administrador', async () => {
        getAdminUser.mockResolvedValue(null);
        expect((await setItemsReceived(input)).success).toBe(false);
        expect(rpc).not.toHaveBeenCalled();
    });

    it('rechaza selecciones inválidas', async () => {
        for (const bad of [[], [{ id: 'x', received: 1 }], [{ id: ID, received: -1 }]]) {
            expect((await setItemsReceived(bad)).success).toBe(false);
        }
        expect(rpc).not.toHaveBeenCalled();
    });

    it('si falta alguna camisa del pedido no le escribe al cliente', async () => {
        expect(await setItemsReceived(input)).toMatchObject({ success: true, completed: 0, emailed: 0 });
        expect(rpc).toHaveBeenCalledWith('set_items_received', { p_items: input, p_changed_by: 'admin-1' });
        expect(sendEmail).not.toHaveBeenCalled();
        expect(writeAdminLog).toHaveBeenCalledWith('admin@example.com', 'RECEIVE_SHIRTS', expect.anything());
    });

    it('un correo por pedido completo, y dice a quién no se le pudo avisar', async () => {
        rpc.mockResolvedValue({
            data: [
                { order_id: 'o1', customer_name: 'Ana', customer_email: 'ana@example.com' },
                { order_id: 'o2', customer_name: 'Beto', customer_email: null },
                { order_id: 'o3', customer_name: 'Caro', customer_email: 'caro@example.com' },
            ],
            error: null,
        });
        sendEmail.mockResolvedValueOnce({ success: true, data: { data: { id: 'x' }, error: null } });
        sendEmail.mockResolvedValueOnce({ success: true, data: { data: null, error: { message: 'rate limit' } } });
        expect(await setItemsReceived(input)).toEqual({ success: true, completed: 3, emailed: 1, notEmailed: ['Beto', 'Caro'] });
        expect(sendEmail).toHaveBeenCalledTimes(2);
        expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ orderId: 'o1', status: 'ready_for_delivery' }));
    });

    it('explica cuando el pedido cambió mientras tanto', async () => {
        rpc.mockResolvedValue({ data: null, error: { message: 'ORDER_NOT_WAITING' } });
        const result = await setItemsReceived(input);
        expect(result.error).toMatch(/ya cambió de estado/);
        expect(writeAdminLog).not.toHaveBeenCalled();
    });

    it('si falla el registro, la llegada sigue guardada', async () => {
        writeAdminLog.mockRejectedValue(new Error('x'));
        expect((await setItemsReceived(input, true)).success).toBe(true);
        expect(writeAdminLog).toHaveBeenCalledWith(expect.anything(), 'UNDO_RECEIVED_SHIRTS', expect.anything());
    });
});
