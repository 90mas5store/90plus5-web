import { describe, expect, it } from 'vitest';
import { isBotUserAgent } from '@/lib/analytics/exclusion';

describe('clientes que llegan desde una red social', () => {
    it.each([
        ['TikTok', 'Mozilla/5.0 (Linux; Android 14; SM-A155M) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview/d8a21c6'],
        ['Pinterest', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [Pinterest/iOS]'],
        ['Instagram', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0'],
        ['Facebook', 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0]'],
    ])('se mide al que entra por %s', (_name, userAgent) => {
        expect(isBotUserAgent(userAgent)).toBe(false);
    });

    it.each([
        'Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com)',
        'Mozilla/5.0 (compatible; Pinterestbot/1.0; +http://www.pinterest.com/bot.html)',
        'WhatsApp/2.23.20.0',
    ])('sus robots siguen fuera: %s', (userAgent) => {
        expect(isBotUserAgent(userAgent)).toBe(true);
    });
});
