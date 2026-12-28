'use client';

import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { INPUT, SECONDARY } from '@/components/admin/surfaces';
import type { BannerCopy } from '@/lib/ai/bannerCopy';

interface BannerCopyAssistantProps {
    title: string;
    shirts: string[];
    onApply: (copy: BannerCopy) => void;
}

/** Propone título, frase y etiqueta a partir del contexto y las camisas. Nada se guarda hasta "Guardar Todo". */
export default function BannerCopyAssistant({ title, shirts, onApply }: BannerCopyAssistantProps) {
    const [context, setContext] = useState('');
    const [options, setOptions] = useState<BannerCopy[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const suggest = async () => {
        setIsLoading(true);
        setError('');
        try {
            const res = await fetch('/api/admin/ai/banner-copy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ context, title, shirts }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setOptions(data.options);
        } catch (err) {
            setError(err instanceof Error && err.message ? err.message : 'No se pudo conectar. Probá de nuevo.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-3 border-b border-white/[0.06] pb-6">
            <label htmlFor="banner-context" className="block text-sm font-bold text-white">
                ¿De qué trata esta colección?
            </label>
            <textarea
                id="banner-context"
                rows={2}
                maxLength={600}
                value={context}
                onChange={(event) => setContext(event.target.value)}
                placeholder="Ej: los clubes que siguen vivos en Champions, para ver el partido con los amigos"
                className={`${INPUT} w-full`}
            />
            <button type="button" onClick={suggest} disabled={isLoading || !(context.trim() || title.trim() || shirts.length)} className={`${SECONDARY} inline-flex items-center gap-2 disabled:opacity-50`}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
                {isLoading ? 'Escribiendo opciones…' : options.length ? 'Proponer otras' : 'Proponer textos con IA'}
            </button>
            {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
            {options.length > 0 && (
                <ul className="divide-y divide-white/[0.06]">
                    {options.map((option) => (
                        <li key={option.title + option.subtitle} className="flex items-center justify-between gap-4 py-3">
                            <div className="min-w-0">
                                <p className="text-sm font-extrabold text-white">{option.title}</p>
                                <p className="text-xs text-neutral-400"><strong>{option.badge}.</strong> {option.subtitle}</p>
                            </div>
                            <button type="button" onClick={() => onApply(option)} className={`${SECONDARY} shrink-0`}>Usar</button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
