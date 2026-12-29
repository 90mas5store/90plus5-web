import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';

interface MenuCardProps {
    badge: string;
    title: string;
    text: string;
    /** El botón: enlace en la tienda, muestra en la vista previa del admin. */
    children: ReactNode;
}

/** Tarjeta del menú de categorías en la computadora. El admin la usa tal cual en su vista previa. */
export default function MenuCard({ badge, title, text, children }: MenuCardProps) {
    return (
        <div className="flex w-[220px] shrink-0 flex-col justify-between p-4 rounded-2xl bg-gradient-to-br from-red-950/40 via-white/[0.02] to-transparent border border-white/10 relative overflow-hidden">
            <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white uppercase tracking-wider mb-2">
                    <Sparkles aria-hidden className="w-3 h-3 text-amber-400" />
                    {badge}
                </span>
                <h3 className="font-bold text-white text-sm leading-snug tracking-tight">{title}</h3>
                <p className="text-xs text-white/70 mt-1 leading-relaxed">{text}</p>
            </div>
            <div className="mt-3">{children}</div>
        </div>
    );
}
