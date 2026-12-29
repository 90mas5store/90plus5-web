import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { SEARCH_CONSOLE } from '@/lib/config/searchConsole';
import type { SearchConsoleResponse } from '@/lib/search-console/types';

type SetupResponse = Exclude<SearchConsoleResponse, { status: 'ready' }>;

const Code = ({ children }: { children: ReactNode }) => <code className="break-all text-neutral-200">{children}</code>;

function getMessage(response: SetupResponse): { title: string; detail: ReactNode } {
    const variable = <Code>{SEARCH_CONSOLE.credentialsEnvVar}</Code>;
    switch (response.status) {
        case 'no_access':
            return {
                title: 'Falta dar acceso en Google',
                detail: (
                    <>
                        En Search Console abrí Configuración, después Usuarios y permisos, y agregá este correo con permiso Restringido: <Code>{response.serviceAccountEmail}</Code>
                    </>
                ),
            };
        case 'api_disabled':
            return {
                title: 'Falta encender el servicio de Google',
                detail: 'En Google Cloud, dentro del proyecto de la cuenta de servicio, activá «Google Search Console API» y esperá unos minutos.',
            };
        case 'invalid_credentials':
            return { title: 'Google rechazó la clave', detail: <>Revisá que {variable} tenga el contenido completo del archivo y que la clave siga activa.</> };
        default:
            return { title: 'Conectá Google Search Console', detail: <>Guardá el archivo de la cuenta de servicio en la variable {variable} de Vercel y volvé a publicar.</> };
    }
}

export default function GoogleSetupCard({ response }: { response: SetupResponse }) {
    const { title, detail } = getMessage(response);
    return (
        <section className={CARD}>
            <SectionHeader title={title} description={detail} />
            <a href={SEARCH_CONSOLE.consoleUrl} target="_blank" rel="noopener noreferrer" className={ADD_BUTTON}>
                Abrir Search Console <ExternalLink aria-hidden className="h-4 w-4" />
            </a>
        </section>
    );
}
