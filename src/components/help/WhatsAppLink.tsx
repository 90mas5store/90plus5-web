import type { ReactNode } from 'react';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import { buttonClass } from '@/lib/ui/button';
import { getWhatsappLink } from '@/lib/whatsapp';

/** Acción principal de las páginas de información: abre WhatsApp con el mensaje ya escrito. */
export default function WhatsAppLink({ message, children, layout = 'w-full sm:w-auto' }: { message: string; children: ReactNode; layout?: string }) {
    return (
        <a
            href={getWhatsappLink({ message })}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass('primary', 'md', `no-underline ${layout}`)}
        >
            <WhatsAppIcon className="w-4 h-4 shrink-0" />
            {children}
        </a>
    );
}
