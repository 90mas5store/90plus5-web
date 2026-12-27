import { describe, expect, it } from 'vitest';
import { INITIAL_HELP_CENTER, flattenHelp, resolveHelpTopics } from '@/lib/config/helpCenter';
import { buildFaqJsonLd } from '@/lib/seo/catalogJsonLd';
import { INITIAL_ORDER_POLICY as policy } from '@/lib/config/orderPolicy';
import { paymentPillarText, type PublicPaymentInfo } from '@/lib/config/paymentCopy';

const banks = ['Banco Uno', 'Banco Dos'];
const helpItems = (payment: PublicPaymentInfo) => flattenHelp(resolveHelpTopics(INITIAL_HELP_CENTER, { payment, policy }));

describe('textos de pago', () => {
    it('no promete tarjeta si no está disponible', () => {
        const payment = { cardEnabled: false, banks };
        const text = JSON.stringify(helpItems(payment)) + paymentPillarText(payment);
        expect(text).not.toMatch(/tarjeta|\bvisa\b/i);
        expect(text).toContain('Banco Uno y Banco Dos');
    });

    it('anuncia tarjeta cuando está activa', () => {
        const payment = { cardEnabled: true, banks };
        expect(paymentPillarText(payment)).toContain('tarjeta');
        expect(JSON.stringify(helpItems(payment))).toContain('Visa');
    });

    it('el JSON-LD repite las preguntas visibles', () => {
        const faqs = helpItems({ cardEnabled: false, banks: [] });
        expect(buildFaqJsonLd(faqs).mainEntity.map((q) => q.name)).toEqual(faqs.map((f) => f.question));
    });
});
