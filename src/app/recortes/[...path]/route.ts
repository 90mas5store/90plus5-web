import { cutOutStoragePath } from '@/lib/images/cutout.server';

/** Foto de una camisa sin fondo. Se arma una vez y queda guardada en la red de Vercel. */
export async function GET(_request: Request, { params }: { params: { path: string[] } }) {
    try {
        const image = await cutOutStoragePath(params.path.map(decodeURIComponent).join('/'));
        if (!image) return new Response(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
        return new Response(new Uint8Array(image), {
            headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=2592000, s-maxage=31536000, immutable' },
        });
    } catch (error) {
        console.error('[recortes]', error);
        return new Response(null, { status: 502 });
    }
}
