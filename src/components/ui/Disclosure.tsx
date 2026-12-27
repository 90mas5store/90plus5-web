import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** Bloque plegado que se abre al tocarlo. Nativo: funciona sin JavaScript y su texto está en el HTML. */
export default function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
    return (
        <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white/40 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">{summary}</span>
                <ChevronDown
                    aria-hidden="true"
                    className="w-4 h-4 shrink-0 text-white/60 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
            </summary>
            {children}
        </details>
    );
}
