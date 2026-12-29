import { beforeEach, describe, expect, it, vi } from 'vitest';

const BANK = { id: '11111111-1111-4111-8111-111111111111', slug: 'prueba', banco: 'Banco Prueba', titular: 'Ana', numero: '1111222233', tipo: 'Ahorro', activo: true, orden: 1 };

const logs = vi.fn();
const sendMail = vi.fn();
let logError: { message: string } | null = null;

/** Consulta encadenable: todas las lecturas de `bank_accounts` devuelven la cuenta de prueba. */
function query(table: string) {
    const result = {
        data: table === 'admin_whitelist' ? [{ email: 'Duena@example.com' }] : [BANK],
        error: null,
    };
    const chain: Record<string, unknown> = {
        maybeSingle: async () => ({ data: BANK, error: null }),
        insert: async (row: unknown) => {
            if (table === 'admin_logs') logs(row);
            return { error: table === 'admin_logs' ? logError : null };
        },
        then: (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve),
    };
    for (const method of ['select', 'update', 'delete', 'eq', 'order']) chain[method] = () => chain;
    return chain;
}

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: query }) }));
vi.mock('@/lib/auth/requireAdminApi', () => ({ requireAdminApi: async () => null }));
vi.mock('@/lib/auth/getAdminUser', () => ({ getAdminUser: async () => ({ id: 'u1', email: 'admin@example.com' }) }));
vi.mock('@/lib/config/revalidatePayments', () => ({ revalidatePaymentPages: vi.fn() }));
vi.mock('@/lib/communications/sendStoreEmail', () => ({ sendStoreEmail: (mail: unknown) => sendMail(mail) }));

import { POST } from '@/app/api/admin/settings/bancos/route';
import { CONTACT } from '@/lib/config/site';

const post = (body: object) => POST(new Request('http://localhost:3000/api', { method: 'POST', body: JSON.stringify(body) }));

describe('Cambios en cuentas bancarias', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        logError = null;
        sendMail.mockResolvedValue(undefined);
    });

    it('cambiar el número queda registrado y avisa a la tienda y a los Super Admin', async () => {
        const res = await post({ type: 'bank', action: 'save', data: { ...BANK, numero: '9999888877' } });
        expect(await res.json()).toEqual({ success: true, logged: true, alerted: true });
        expect(logs).toHaveBeenCalledWith(expect.objectContaining({
            admin_email: 'admin@example.com',
            action: 'UPDATE_BANK_ACCOUNT',
            details: { Banco: 'Banco Prueba', 'Número de cuenta': '1111222233 → 9999888877' },
        }));
        expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual([CONTACT.alertEmail, 'duena@example.com']);
        expect(JSON.stringify(sendMail.mock.calls)).not.toContain('9999888877');
    });

    it('eliminar una cuenta guarda sus datos', async () => {
        await post({ type: 'bank', action: 'delete', data: { id: BANK.id } });
        expect(logs.mock.calls[0][0]).toMatchObject({ action: 'DELETE_BANK_ACCOUNT', details: { 'Número de cuenta': '1111222233' } });
    });

    it('reordenar no avisa', async () => {
        await post({ type: 'bank', action: 'reorder', data: [{ id: BANK.id, orden: 2 }] });
        expect(logs).not.toHaveBeenCalled();
        expect(sendMail).not.toHaveBeenCalled();
    });

    it('si el registro falla, el correo sale igual', async () => {
        logError = { message: 'sin conexión' };
        const res = await post({ type: 'bank', action: 'toggle', data: { id: BANK.id, activo: false } });
        expect(await res.json()).toEqual({ success: true, logged: false, alerted: true });
    });
});
