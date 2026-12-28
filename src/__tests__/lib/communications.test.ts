import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
    COMMUNICATION_PRESETS,
    interpolateVariables,
    renderCommunicationHtml,
    sanitizeEmailUrl,
} from '@/lib/communications/templates';
import {
    buildUnsubscribeUrl,
    createUnsubscribeToken,
    verifyUnsubscribeToken,
} from '@/lib/communications/unsubscribeToken';

describe('communications templates', () => {
    it('interpolates {{nombre}} and {{pedido}} cleanly', () => {
        const result = interpolateVariables(
            'Hola {{nombre}}, actualización de tu pedido {{pedido}}.',
            {
                customerName: 'Carlos Eduardo Mejía',
                orderId: '9f8e7d6c-1234-4321-abcd-1234567890ab',
            }
        );
        expect(result).toBe('Hola Carlos, actualización de tu pedido #9F8E7D6C.');
    });

    it('handles missing orderId without leaving double spaces', () => {
        const result = interpolateVariables(
            'Hola {{nombre}}, sobre tu pedido {{pedido}} en tienda.',
            {
                customerName: 'Ana',
                orderId: null,
            }
        );
        expect(result).toBe('Hola Ana, sobre tu pedido en tienda.');
    });

    it('escapes HTML injection and rejects javascript: URLs', () => {
        const rendered = renderCommunicationHtml({
            campaignType: 'transactional',
            templateKey: 'custom',
            subject: 'Aviso <script>alert(1)</script>',
            heading: 'Título <b>seguro</b>',
            body: 'Hola {{nombre}},\n\n**Importante:** <img src=x onerror=alert(1)>',
            customerName: 'Luis',
            ctaLabel: 'Abrir',
            ctaUrl: 'javascript:alert(1)',
        });

        expect(rendered.html).not.toContain('<script>');
        expect(rendered.html).not.toContain('<img src=x');
        expect(rendered.html).not.toContain('javascript:alert');
        expect(rendered.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
        expect(rendered.html).toContain('<strong style="color:#ffffff;font-weight:700;">Importante:</strong>');
        expect(sanitizeEmailUrl('javascript:void(0)')).toBe('');
    });

    it('includes unsubscribe link only for marketing emails', () => {
        const marketing = renderCommunicationHtml({
            campaignType: 'marketing',
            templateKey: 'promotion',
            subject: 'Promo',
            heading: 'Promo',
            body: 'Mensaje promocional de prueba para clientes.',
            unsubscribeUrl: 'https://90mas5.store/desuscribir?email=a@b.com&token=abc',
        });

        const transactional = renderCommunicationHtml({
            campaignType: 'transactional',
            templateKey: 'delay_apology',
            subject: 'Aviso',
            heading: 'Disculpa',
            body: 'Mensaje operativo de prueba sobre pedido.',
            orderId: '11111111-2222-3333-4444-555555555555',
            ctaLabel: 'Ver estado de mi pedido',
            unsubscribeUrl: 'https://90mas5.store/desuscribir?email=a@b.com&token=abc',
        });

        expect(marketing.html).toContain('Dejar de recibir estos correos');
        expect(transactional.html).not.toContain('Dejar de recibir estos correos');
        expect(transactional.html).toContain('#11111111');
        expect(transactional.html).toContain('/rastreo?order=11111111-2222-3333-4444-555555555555');
    });

    it('contains zero hardcoded season years in presets', () => {
        const yearPattern = /\b20\d{2}\/\d{2}\b|\b2[4-9]\/2[5-9]\b/;
        for (const preset of Object.values(COMMUNICATION_PRESETS)) {
            expect(preset.subject).not.toMatch(yearPattern);
            expect(preset.heading).not.toMatch(yearPattern);
            expect(preset.body).not.toMatch(yearPattern);
        }
    });
});

describe('unsubscribe HMAC tokens', () => {
    const prevSecret = process.env.EMAIL_UNSUBSCRIBE_SECRET;

    beforeEach(() => {
        process.env.EMAIL_UNSUBSCRIBE_SECRET = 'test-secret-for-unit-tests-only';
    });

    afterEach(() => {
        if (prevSecret === undefined) {
            delete process.env.EMAIL_UNSUBSCRIBE_SECRET;
        } else {
            process.env.EMAIL_UNSUBSCRIBE_SECRET = prevSecret;
        }
    });

    it('verifies valid tokens regardless of email case and rejects tampered tokens', () => {
        const token = createUnsubscribeToken('Cliente@Ejemplo.com');
        expect(verifyUnsubscribeToken('cliente@ejemplo.com', token)).toBe(true);
        expect(verifyUnsubscribeToken('otro@ejemplo.com', token)).toBe(false);
        expect(verifyUnsubscribeToken('cliente@ejemplo.com', `${token}x`)).toBe(false);
    });

    it('builds valid unsubscribe URL with email, token and optional campaignId', () => {
        const url = buildUnsubscribeUrl('Fan@Test.com', '11111111-2222-3333-4444-555555555555');
        const parsed = new URL(url);
        expect(parsed.pathname).toBe('/desuscribir');
        expect(parsed.searchParams.get('email')).toBe('fan@test.com');
        expect(parsed.searchParams.get('c')).toBe('11111111-2222-3333-4444-555555555555');
        expect(
            verifyUnsubscribeToken(
                parsed.searchParams.get('email') || '',
                parsed.searchParams.get('token') || ''
            )
        ).toBe(true);
    });
});
