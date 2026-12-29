'use client';

import { useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import FormFooter from '@/components/admin/ui/FormFooter';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON, HINT, NOTICE, TEXT_BUTTON } from '@/components/admin/ui/styles';
import {
    HELP_LIMITS,
    HELP_VARIABLES,
    findUnknownVariables,
    helpCenterSchema,
    type HelpCenter,
    type HelpTopic,
} from '@/lib/config/helpCenter';
import { INFO_ROUTES } from '@/lib/config/routes';
import HelpTopicEditor from './HelpTopicEditor';
import { useSaveSetting } from './useSaveSetting';

/** Identificador libre para un tema nuevo. Se fija al crearlo: los enlaces a ese tema no cambian al renombrarlo. */
function newTopicId(topics: HelpTopic[]): string {
    let number = topics.length + 1;
    while (topics.some(({ id }) => id === `tema-${number}`)) number += 1;
    return `tema-${number}`;
}

export default function HelpCenterForm({ initial }: { initial: HelpCenter }) {
    const [topics, setTopics] = useState(initial.topics);
    const { save, saving } = useSaveSetting<{ help: HelpCenter }>('POST', 'Preguntas guardadas');

    const parsed = helpCenterSchema.safeParse({ topics });
    const unknown = findUnknownVariables({ topics });
    const problem = !parsed.success
        ? parsed.error.issues[0]?.message
        : unknown.length > 0
        ? `{${unknown[0]}} no existe. Revisá la lista de datos que se llenan solos.`
        : null;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!parsed.success || problem) return;
        const saved = await save(parsed.data);
        if (saved) setTopics(saved.help.topics);
    };

    return (
        <form onSubmit={handleSubmit} className={CARD}>
            <SectionHeader title="Preguntas frecuentes" description="Salen en Ayuda. Las de «Seguimiento» también salen en Rastreo.">
                <a href={INFO_ROUTES.help} target="_blank" rel="noopener noreferrer" className={TEXT_BUTTON}>
                    <ExternalLink aria-hidden className="h-4 w-4" />
                    Ver
                </a>
            </SectionHeader>

            <details className={`mb-2 ${HINT}`}>
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-neutral-200">Datos que se llenan solos</summary>
                <ul className="mt-2 grid sm:grid-cols-2 gap-x-6 gap-y-1">
                    {Object.entries(HELP_VARIABLES).map(([name, { hint }]) => (
                        <li key={name}><code className="text-white">{`{${name}}`}</code> · {hint}</li>
                    ))}
                </ul>
            </details>

            <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {topics.map((topic, index) => (
                    <HelpTopicEditor
                        key={topic.id}
                        topic={topic}
                        onChange={(next) => setTopics(topics.map((current, i) => (i === index ? next : current)))}
                        onRemove={() => setTopics(topics.filter((_, i) => i !== index))}
                    />
                ))}
            </div>

            <div className="mt-4 space-y-4">
                <button
                    type="button"
                    disabled={topics.length >= HELP_LIMITS.topics}
                    onClick={() => setTopics([...topics, { id: newTopicId(topics), title: '', items: [] }])}
                    className={ADD_BUTTON}
                >
                    <Plus aria-hidden className="h-4 w-4" /> Agregar tema
                </button>
                <FormFooter saving={saving} disabled={Boolean(problem)} submitLabel="Guardar preguntas">
                    {problem && <p role="alert" className={NOTICE}>{problem}</p>}
                </FormFooter>
            </div>
        </form>
    );
}
