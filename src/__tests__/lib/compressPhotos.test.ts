// @vitest-environment node
import sharp from 'sharp';
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const files = vi.hoisted(() => new Map<string, Blob>());
const bucket = {
    upload: async (path: string, body: BlobPart, { contentType }: { contentType: string }) => {
        files.set(path, new Blob([body], { type: contentType }));
        return { error: null };
    },
    download: async (path: string) => (files.has(path) ? { data: files.get(path), error: null } : { data: null, error: { message: 'no existe' } }),
    exists: async (path: string) => ({ data: files.has(path) }),
    remove: async (paths: string[]) => { paths.forEach((path) => files.delete(path)); return { error: null }; },
    getPublicUrl: (path: string) => ({ data: { publicUrl: `https://x.supabase.co/storage/v1/object/public/products/${path}` } }),
};
const client = { storage: { from: () => bucket } };
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client }));
vi.mock('@/lib/auth/requireAdminApi', () => ({ requireAdminApi: async () => null }));

import { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/images/variants/route';
import { compressInboxPhoto } from '@/lib/images/generateVariants';
import { recentPhoto } from '@/lib/images/recentPhotos';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import { masterPathFor } from '@/lib/images/variants';

const png = () => sharp({ create: { width: 1600, height: 2000, channels: 4, background: '#cc000080' } }).png().toBuffer();
const upload = async (name: string, body: BlobPart, type: string, compress = true) =>
    uploadToStorage(client as unknown as SupabaseClient, new File([body], name, { type }), { compress });

describe('fotos PNG a WebP', () => {
    beforeEach(() => {
        files.clear();
        vi.stubGlobal('fetch', (path: string, init: RequestInit) => POST(new NextRequest(`http://localhost${path}`, { method: 'POST', body: init.body as string })));
    });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('guarda la foto final en WebP, con sus versiones y transparencia, y borra el PNG', async () => {
        const url = await upload('recorte.png', new Uint8Array(await png()), 'image/png');
        const name = url.split('/').pop()!;
        expect(name).toMatch(/\.webp$/);
        expect([...files.keys()].sort()).toEqual([name, ...[1080, 1600, 256, 640].map((width) => `variants/w${width}/${name}`)].sort());
        const master = Buffer.from(await files.get(name)!.arrayBuffer());
        expect(await sharp(master).metadata()).toMatchObject({ format: 'webp', width: 1600, height: 2000, hasAlpha: true });
        expect(recentPhoto(url)).toBeDefined();
    });

    it('sin pedirlo, los PNG quedan como están (logos y correos)', async () => {
        expect(await upload('logo.png', new Uint8Array(await png()), 'image/png', false)).toMatch(/products\/[^/]+\.png$/);
    });

    it('si se perdió la respuesta, el reintento encuentra la foto lista', async () => {
        files.set('entrada/a.png', new Blob([new Uint8Array(await png())], { type: 'image/png' }));
        expect(await compressInboxPhoto('products', 'entrada/a.png')).toBe('a.webp');
        expect(await compressInboxPhoto('products', 'entrada/a.png')).toBe('a.webp');
    });

    it('solo toca los PNG que están en espera', async () => {
        expect(masterPathFor('products', 'a.png')).toBeNull();
        expect(masterPathFor('products', 'entrada/a.jpg')).toBeNull();
        expect(masterPathFor('products', 'entrada/payment-proofs/a.png')).toBeNull();
        await expect(compressInboxPhoto('products', 'a.png')).rejects.toThrow();
    });
});
