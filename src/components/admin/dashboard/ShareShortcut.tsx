'use client';

import { useState } from 'react';
import { Link2 } from 'lucide-react';
import ShareLinkSheet from '@/components/admin/share/ShareLinkSheet';
import { ADD_BUTTON } from '@/components/admin/ui/styles';

export default function ShareShortcut() {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className={`${ADD_BUTTON} col-span-2`}>
                <Link2 aria-hidden className="h-4 w-4 shrink-0" />
                Compartir enlace
            </button>
            {open && <ShareLinkSheet onClose={() => setOpen(false)} />}
        </>
    );
}
