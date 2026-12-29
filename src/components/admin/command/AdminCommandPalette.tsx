'use client';

import { useEffect, useState } from 'react';
import { OPEN_SEARCH_EVENT } from '@/components/admin/nav/openSearch';
import SearchWindow from './SearchWindow';

const TYPING = ['INPUT', 'TEXTAREA', 'SELECT'];

/** Escucha los botones de buscar, Ctrl + K y «/». */
export default function AdminCommandPalette() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const show = () => setOpen(true);
        const onKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setOpen((value) => !value);
                return;
            }
            const focused = document.activeElement as HTMLElement | null;
            if (event.key !== '/' || focused?.isContentEditable || TYPING.includes(focused?.tagName ?? '')) return;
            event.preventDefault();
            show();
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener(OPEN_SEARCH_EVENT, show);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener(OPEN_SEARCH_EVENT, show);
        };
    }, []);

    return open ? <SearchWindow onClose={() => setOpen(false)} /> : null;
}
