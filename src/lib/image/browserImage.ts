import { recentPhoto, rememberPhoto } from '@/lib/images/recentPhotos';

/**
 * Carga un HTMLImageElement desde File, Blob o URL de forma segura frente a CORS.
 */
export async function loadImageCorsSafe(
    imageSource: File | Blob | string
): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
    let objectUrl: string | null = null;

    const cleanup = () => {
        if (objectUrl) {
            try {
                URL.revokeObjectURL(objectUrl);
            } catch {
                // Ignorar
            }
            objectUrl = null;
        }
    };

    const loadFromSrc = (src: string, useCrossOrigin: boolean): Promise<HTMLImageElement> =>
        new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            if (useCrossOrigin) {
                img.crossOrigin = 'anonymous';
            }
            img.onload = () => resolve(img);
            img.onerror = () =>
                reject(
                    new Error(
                        'No se pudo cargar o decodificar la imagen. Verifica que el archivo no esté corrupto o bloqueado por CORS.'
                    )
                );
            img.src = src;
        });

    if (typeof imageSource === 'string') {
        if (/^https?:\/\//i.test(imageSource)) {
            try {
                let photo = recentPhoto(imageSource);
                if (!photo) {
                    const res = await fetch(imageSource, { mode: 'cors' });
                    if (res.ok) {
                        photo = await res.blob();
                        rememberPhoto(imageSource, photo);
                    }
                }
                if (photo) {
                    objectUrl = URL.createObjectURL(photo);
                    const img = await loadFromSrc(objectUrl, false);
                    return { img, cleanup };
                }
            } catch {
                cleanup();
            }
        }

        const img = await loadFromSrc(imageSource, true);
        return { img, cleanup };
    }

    objectUrl = URL.createObjectURL(imageSource);
    try {
        const img = await loadFromSrc(objectUrl, false);
        return { img, cleanup };
    } catch (err) {
        cleanup();
        throw err;
    }
}

/** Dibuja la imagen en un lienzo propio, sin pasar de `maxSide` y con fondo si se indica. */
export function drawToCanvas(img: HTMLImageElement, maxSide = Infinity, background?: string): HTMLCanvasElement {
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('El navegador no pudo preparar la foto.');
    ctx.imageSmoothingQuality = 'high';
    if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('El navegador no pudo preparar la foto.'))), type, quality);
    });
}

/**
 * Convierte un Blob o URL a un objeto File listo para subir a Supabase Storage.
 */
export function blobToFile(blob: Blob, originalFileName: string): File {
    const baseName = originalFileName.replace(/\.[^/.]+$/, '');
    const newFileName = `${baseName}-sin-fondo-${Date.now()}.png`;
    return new File([blob], newFileName, { type: 'image/png' });
}
