import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SAVE_FAILED, saveErrorMessage } from '@/lib/admin/saveError';
import { clearAttempts, lockedMinutes, recordFailedAttempt } from '@/lib/auth/loginAttempts';

describe('saveErrorMessage', () => {
    beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));

    it('traduce lo que se entiende y esconde lo técnico', () => {
        expect(saveErrorMessage({ code: '23505', message: 'duplicate key value violates…' })).toContain('Ya existe');
        expect(saveErrorMessage({ code: 'PGRST204', message: 'column not found' })).toBe(SAVE_FAILED);
        expect(saveErrorMessage(new TypeError('x is not a function'), 'No se pudo.')).toBe('No se pudo.');
        expect(saveErrorMessage(new TypeError('Failed to fetch'))).toContain('No hay conexión');
    });

    it('deja pasar los mensajes que escribió la tienda', () => {
        expect(saveErrorMessage(new Error('Falta el nombre'))).toBe('Falta el nombre');
    });
});

describe('intentos de entrada', () => {
    beforeEach(() => sessionStorage.clear());

    it('frena al quinto intento y se limpia al entrar', () => {
        expect([1, 2, 3, 4].map(recordFailedAttempt)).toEqual([4, 3, 2, 1]);
        expect(lockedMinutes()).toBe(0);
        expect(recordFailedAttempt()).toBe(0);
        expect(lockedMinutes()).toBe(15);
        clearAttempts();
        expect(lockedMinutes()).toBe(0);
    });

    it('vuelve a dejar probar cuando pasan 15 minutos', () => {
        vi.useFakeTimers();
        for (let i = 0; i < 5; i++) recordFailedAttempt();
        vi.advanceTimersByTime(15 * 60 * 1000 + 1);
        expect(lockedMinutes()).toBe(0);
        vi.useRealTimers();
    });
});
