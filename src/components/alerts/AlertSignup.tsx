'use client';

import EmailForm from '@/components/ui/EmailForm';

type AlertSignupProps = { topic: 'closing'; cutoff: string } | { topic: 'team'; teamSlug: string; teamName: string };

/** Pedir un aviso por correo. No se activa hasta que lo confirmen desde su bandeja. */
export default function AlertSignup(props: AlertSignupProps) {
    const isTeam = props.topic === 'team';
    const title = isTeam ? `¿Te avisamos cuando llegue algo nuevo de ${props.teamName}?` : '¿Todavía lo estás pensando?';
    const text = isTeam
        ? 'Un correo cuando subamos modelos nuevos de este equipo. Nada más.'
        : `Los pedidos cierran el ${props.cutoff}. Te mandamos un correo antes de cada cierre.`;

    return (
        <section aria-label={title} className="max-w-7xl mx-auto px-4 sm:px-6 mb-10">
            <div className="grid gap-4 lg:grid-cols-2 lg:gap-10 lg:items-center border-y border-white/[0.08] py-6">
                <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">{title}</h2>
                    <p className="mt-0.5 text-sm text-neutral-400 leading-relaxed">{text}</p>
                </div>
                <EmailForm
                    endpoint="/api/alerts/subscribe"
                    payload={isTeam ? { topic: 'team', teamSlug: props.teamSlug } : { topic: 'closing' }}
                    submitLabel="Avisarme"
                    success={(email) => (
                        <p className="text-sm leading-relaxed text-neutral-200">
                            <strong className="text-white">Falta un paso.</strong> Abrí el correo que enviamos a{' '}
                            <strong className="break-all text-white">{email}</strong> y confirmá el aviso.
                        </p>
                    )}
                />
            </div>
        </section>
    );
}
