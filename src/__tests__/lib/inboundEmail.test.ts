import { describe, expect, it } from 'vitest';
import { renderInboundEmail } from '@/lib/communications/inboundEmail';

describe('renderInboundEmail', () => {
    it('escapa remitente, asunto y mensaje', () => {
        const { html } = renderInboundEmail({
            from: '"<img src=x onerror=1>" <x@example.com>',
            subject: '<a href="https://malo.example">Factura</a>',
            text: '<script>alert(1)</script>',
        });
        expect(html).not.toMatch(/<(img|a|script)\b/);
    });

    it('un correo con diseño llega como texto, sin enlaces disfrazados', () => {
        const { html, subject } = renderInboundEmail({
            from: 'x@example.com',
            subject: 'Tu cuenta',
            html: '<style>p{}</style><p>Entrá <a href="https://malo.example">aquí</a></p><p>Gracias &lt;b&gt;</p>',
        });
        expect(subject).toBe('[Externo] Tu cuenta');
        expect(html).toContain('Entrá aquí');
        expect(html).not.toContain('malo.example');
        expect(html).not.toContain('<b>');
    });

    it('avisa cuando no se pudo leer el mensaje', () => {
        expect(renderInboundEmail({ from: 'x@example.com' }).text).toContain('No se pudo leer el mensaje');
    });
});
