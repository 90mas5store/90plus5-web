import { EMAIL_SITE_URL } from '@/lib/config/site';

/**
 * El correo real, aislado de la página y sin scripts.
 * `allow-same-origin` solo permite que carguen el logo y los íconos de este mismo sitio.
 */
export default function EmailFrame({ html }: { html: string }) {
    const local = typeof window === 'undefined' ? html : html.replaceAll(`src="${EMAIL_SITE_URL}/`, `src="${window.location.origin}/`);
    return (
        <div className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#07080a]">
            <iframe title="Vista previa del correo" srcDoc={local} sandbox="allow-same-origin" className="w-full h-[460px] sm:h-[520px] bg-[#07080a] block" />
        </div>
    );
}
