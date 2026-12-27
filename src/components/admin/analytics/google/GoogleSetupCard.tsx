import React from 'react';
import { ExternalLink, KeyRound } from 'lucide-react';
import { SEARCH_CONSOLE } from '@/lib/config/searchConsole';
import type { SearchConsoleResponse } from '@/lib/search-console/types';
import { CARD_CLASS } from './styles';

type SetupResponse = Exclude<SearchConsoleResponse, { status: 'ready' }>;

function getMessage(response: SetupResponse): { title: string; detail: React.ReactNode } {
    const envVar = <code className="text-neutral-200 break-all">{SEARCH_CONSOLE.credentialsEnvVar}</code>;

    switch (response.status) {
        case 'no_access':
            return {
                title: 'Falta dar acceso a la propiedad',
                detail: (
                    <>
                        En Search Console abre Configuración → Usuarios y permisos y agrega este correo con permiso
                        Restringido: <code className="text-neutral-200 break-all">{response.serviceAccountEmail}</code>
                    </>
                ),
            };
        case 'api_disabled':
            return {
                title: 'Falta habilitar la API',
                detail: 'En Google Cloud, dentro del proyecto de la cuenta de servicio, habilita «Google Search Console API» y espera unos minutos.',
            };
        case 'invalid_credentials':
            return {
                title: 'Google rechazó las credenciales',
                detail: <>Revisa que {envVar} tenga el contenido completo del archivo JSON y que la clave siga activa.</>,
            };
        default:
            return {
                title: 'Conecta Google Search Console',
                detail: <>Guarda el JSON de la cuenta de servicio en la variable {envVar} y vuelve a desplegar.</>,
            };
    }
}

export default function GoogleSetupCard({ response }: { response: SetupResponse }) {
    const { title, detail } = getMessage(response);

    return (
        <div className={CARD_CLASS}>
            <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                    <KeyRound className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-black text-white tracking-tight">{title}</h2>
                    <p className="text-xs sm:text-sm text-neutral-400 mt-1">{detail}</p>
                    <a
                        href={SEARCH_CONSOLE.consoleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
                    >
                        Abrir Search Console <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                </div>
            </div>
        </div>
    );
}
