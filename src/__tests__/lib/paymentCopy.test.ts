import { describe, expect, it } from 'vitest';
import { buildFaqJsonLd, buildStoreFaqs } from '@/lib/config/faqs';
import { INITIAL_ORDER_POLICY as policy } from '@/lib/config/orderPolicy';
import { paymentPillarText } from '@/lib/config/paymentCopy';

const banks = ['Banco Uno', 'Banco Dos'];

describe('textos de pago', () => {
    it('no promete tarjeta si no está disponible', () => {
        const payment = { cardEnabled: false, banks };
        const text = JSON.stringify(buildStoreFaqs(payment, policy)) + paymentPillarText(payment);
        expect(text).not.toMatch(/tarjeta|visa/i);
        expect(text).toContain('Banco Uno y Banco Dos');
    });

    it('anuncia tarjeta cuando está activa', () => {
        const payment = { cardEnabled: true, banks };
        expect(paymentPillarText(payment)).toContain('tarjeta');
        expect(JSON.stringify(buildStoreFaqs(payment, policy))).toContain('Visa');
    });

    it('el JSON-LD repite las preguntas visibles', () => {
        const faqs = buildStoreFaqs({ cardEnabled: false, banks: [] }, policy);
        expect(buildFaqJsonLd(faqs).mainEntity.map((q) => q.name)).toEqual(faqs.map((f) => f.question));
    });
});
