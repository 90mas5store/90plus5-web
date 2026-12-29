'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import useToastMessage from '@/hooks/useToastMessage';

export default function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
    const toast = useToastMessage();
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('No se pudo copiar');
        }
    };

    return (
        <button type="button" onClick={copy} className={TEXT_BUTTON}>
            {copied ? <Check aria-hidden className="h-4 w-4 text-white" /> : <Copy aria-hidden className="h-4 w-4" />}
            {copied ? 'Copiado' : label}
        </button>
    );
}
