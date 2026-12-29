'use client';

import { useEffect, useState } from 'react';
import { searchQuickSaleCatalogAction, type QuickSaleCatalogProduct } from '@/app/admin/quick-sale-actions';

interface Search {
    results: QuickSaleCatalogProduct[];
    state: 'idle' | 'loading' | 'ready' | 'failed';
}

const TYPING_PAUSE_MS = 250;
const MIN_LETTERS = 2;

/** Busca mientras se escribe y descarta las respuestas que llegan tarde. */
export function useCatalogSearch(query: string): Search {
    const text = query.trim();
    const [answer, setAnswer] = useState<{ text: string; results: QuickSaleCatalogProduct[]; failed: boolean }>({ text: '', results: [], failed: false });

    useEffect(() => {
        if (text.length < MIN_LETTERS) return;
        let current = true;
        const timer = setTimeout(async () => {
            const found = await searchQuickSaleCatalogAction(text).catch(() => null);
            if (current) setAnswer({ text, results: found?.success ? found.products : [], failed: !found?.success });
        }, TYPING_PAUSE_MS);
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [text]);

    if (text.length < MIN_LETTERS) return { results: [], state: 'idle' };
    // Mientras llega la respuesta nueva se dejan los resultados anteriores
    if (answer.text !== text) return { results: answer.results, state: 'loading' };
    return { results: answer.results, state: answer.failed ? 'failed' : 'ready' };
}
