import { describe, expect, it } from 'vitest';
import { describePaymentSettingChange } from '@/lib/payments/paymentSettingsChange';

const bank = { banco: 'Banco Prueba', titular: 'Ana', numero: '1111222233', tipo: 'Ahorro', activo: true, orden: 1 };

describe('describePaymentSettingChange', () => {
    it('guarda el número completo en el registro, pero no en el correo', () => {
        const change = describePaymentSettingChange('bank', bank, { ...bank, numero: '9999888877' })!;
        expect(change.action).toBe('UPDATE_BANK_ACCOUNT');
        expect(change.details['Número de cuenta']).toBe('1111222233 → 9999888877');
        expect(change.summary).toEqual(['**Número de cuenta:** terminada en 2233 → terminada en 8877']);
        expect(change.summary.join()).not.toContain('9999888877');
    });

    it('distingue altas y bajas', () => {
        expect(describePaymentSettingChange('bank', null, bank)?.action).toBe('CREATE_BANK_ACCOUNT');
        const removed = describePaymentSettingChange('bank', bank, null)!;
        expect(removed.action).toBe('DELETE_BANK_ACCOUNT');
        expect(removed.details['Número de cuenta']).toBe('1111222233');
    });

    it('no avisa si solo cambió el orden o no cambió nada', () => {
        expect(describePaymentSettingChange('bank', bank, { ...bank, orden: 5 })).toBeNull();
    });

    it('un cambio parcial no cuenta los campos que no se enviaron', () => {
        expect(describePaymentSettingChange('bank', bank, { activo: false })?.summary).toEqual(['**Visible:** sí → no']);
    });

    it('las instrucciones no se copian al correo', () => {
        const change = describePaymentSettingChange('method', { name: 'Transferencia', instructions: 'a' }, { instructions: 'Depositá a 55554444' })!;
        expect(change.details.Instrucciones).toContain('55554444');
        expect(change.summary.join()).not.toContain('55554444');
    });
});
