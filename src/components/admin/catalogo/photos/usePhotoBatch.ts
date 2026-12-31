import { useCallback, useEffect, useRef, useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';
import { PHOTO_WORKERS, PHOTOS_API_ROUTE } from '@/lib/config/productPhoto';
import { NotPlainError } from '@/lib/image/removeBackground';
import { compressPhoto, makeUniformPhoto, type UniformPhoto } from '@/lib/image/uniformPhoto';
import { uploadToStorage } from '@/lib/images/uploadToStorage';
import { createClient } from '@/lib/supabase/client';

export interface PhotoProduct {
    id: string;
    name: string;
    owner: string;
    image: string;
    /** Foto anterior, si se cambió desde aquí y se puede deshacer */
    previous: string | null;
}

export type PhotoWork =
    | { status: 'working' | 'same' }
    | { status: 'manual' | 'failed'; message: string }
    | (UniformPhoto & { status: 'ready'; preview: string });

export type PhotoStage = 'review' | 'pending' | 'manual' | 'done';

export function stageOf(product: PhotoProduct, work?: PhotoWork): PhotoStage {
    if (work?.status === 'ready') return 'review';
    if (work?.status === 'manual') return 'manual';
    if (work?.status === 'same' || (!work && product.previous)) return 'done';
    return 'pending';
}

async function send<T>(method: string, body: unknown): Promise<T> {
    const res = await fetch(PHOTOS_API_ROUTE, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || 'No se pudo completar. Probá de nuevo.');
    return data as T;
}

/** Prepara fotos en grupo sin tocar la tienda: solo cambian las que el admin aprueba. */
export function usePhotoBatch() {
    const toast = useToastMessage();
    const supabase = useRef(createClient());
    const [products, setProducts] = useState<PhotoProduct[] | null>(null);
    const [work, setWork] = useState<Record<string, PhotoWork>>({});
    const [loadError, setLoadError] = useState(false);
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
    const run = useRef<AbortController | null>(null);
    const previews = useRef(new Map<string, string>());

    useEffect(() => {
        const urls = previews.current;
        fetch(PHOTOS_API_ROUTE)
            .then(async (res) => {
                if (!res.ok) throw new Error();
                setProducts(((await res.json()) as { products: PhotoProduct[] }).products);
            })
            .catch(() => setLoadError(true));
        return () => {
            run.current?.abort();
            urls.forEach((url) => URL.revokeObjectURL(url));
            urls.clear();
        };
    }, []);

    const mark = useCallback((id: string, next?: PhotoWork) => {
        const old = previews.current.get(id);
        if (old) URL.revokeObjectURL(old);
        previews.current.delete(id);
        if (next?.status === 'ready') previews.current.set(id, next.preview);
        setWork(({ [id]: _, ...rest }) => (next ? { ...rest, [id]: next } : rest));
    }, []);

    const setReady = useCallback(
        (id: string, photo: UniformPhoto) => mark(id, { ...photo, status: 'ready', preview: URL.createObjectURL(photo.blob) }),
        [mark]
    );

    const hasUnsaved = Object.values(work).some(({ status }) => status === 'ready');
    useEffect(() => {
        if (!hasUnsaved) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [hasUnsaved]);

    const prepare = async () => {
        const queue = (products ?? []).filter((p) => stageOf(p, work[p.id]) === 'pending');
        if (run.current || queue.length === 0) return;
        const controller = new AbortController();
        run.current = controller;
        const total = queue.length;
        setProgress({ done: 0, total });

        const worker = async () => {
            for (let product = queue.shift(); product && !controller.signal.aborted; product = queue.shift()) {
                const { id, image } = product;
                mark(id, { status: 'working' });
                try {
                    const photo = await makeUniformPhoto(image, controller.signal);
                    if (controller.signal.aborted) return mark(id);
                    if (photo) setReady(id, photo);
                    else mark(id, { status: 'same' });
                } catch (error) {
                    if (controller.signal.aborted) return mark(id);
                    const message = error instanceof Error ? error.message : 'No se pudo preparar la foto.';
                    mark(id, { status: error instanceof NotPlainError ? 'manual' : 'failed', message });
                }
                setProgress((prev) => prev && { ...prev, done: prev.done + 1 });
            }
        };
        await Promise.all(Array.from({ length: PHOTO_WORKERS }, worker));
        if (run.current === controller) run.current = null;
        setProgress(null);
    };

    /** Ejecuta un guardado de un producto, sin permitir otro a la vez sobre el mismo. */
    const withBusy = async (id: string, action: () => Promise<void>) => {
        setBusyIds((prev) => new Set(prev).add(id));
        try {
            await action();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo completar. Probá de nuevo.');
        } finally {
            setBusyIds((prev) => new Set([...prev].filter((other) => other !== id)));
        }
    };

    const replace = (id: string, image: string, previous: string | null) =>
        setProducts((prev) => prev && prev.map((p) => (p.id === id ? { ...p, image, previous } : p)));

    const approve = (product: PhotoProduct) =>
        withBusy(product.id, async () => {
            const photo = work[product.id];
            if (photo?.status !== 'ready') return;
            const extension = photo.blob.type.split('/')[1];
            const file = new File([photo.blob], `${product.id}.${extension}`, { type: photo.blob.type });
            const next = await uploadToStorage(supabase.current, file, { compress: true });
            await send('PATCH', { id: product.id, current: product.image, next, placement: photo.originalPlacement });
            replace(product.id, next, product.image);
            mark(product.id);
        });

    const undo = (product: PhotoProduct) =>
        withBusy(product.id, async () => {
            const { image } = await send<{ image: string }>('DELETE', { id: product.id, current: product.image });
            replace(product.id, image, null);
            toast.success('Volvió la foto anterior');
        });

    return {
        products, work, loadError, progress, busyIds,
        prepare, approve, undo,
        stop: () => run.current?.abort(),
        discard: (id: string) => mark(id, { status: 'manual', message: 'La descartaste. La foto de la tienda no cambió.' }),
        retouch: async (id: string, photo: UniformPhoto) => {
            setReady(id, { ...photo, blob: await compressPhoto(photo.blob) });
            toast.success('Retoque listo. Falta que lo apruebes en «Por aprobar».');
        },
    };
}
