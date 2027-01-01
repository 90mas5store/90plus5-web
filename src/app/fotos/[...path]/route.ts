import { SHARE_IMAGE_EXTENSION } from '@/lib/images/shareImage';
import { getShareImage } from '@/lib/images/shareImage.server';

/** Foto del catálogo en JPEG liviano. Se arma una vez y queda guardada en la red de Vercel. */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
    try {
        const path = (await params).path.map(decodeURIComponent).join('/');
        const image = path.endsWith(SHARE_IMAGE_EXTENSION) ? await getShareImage(path.slice(0, -SHARE_IMAGE_EXTENSION.length)) : null;
        if (!image) return new Response(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
        return new Response(new Uint8Array(image), {
            headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=2592000, s-maxage=31536000, immutable' },
        });
    } catch (error) {
        console.error('[fotos]', error);
        return new Response(null, { status: 502 });
    }
}
