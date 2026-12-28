'use client';

import { useState } from 'react';
import { ExternalLink, Loader2, Plus, Save } from 'lucide-react';
import { CARD, PRIMARY, SECONDARY } from '@/components/admin/surfaces';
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
        ? `La variable {${unknown[0]}} no existe`
        : null;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!parsed.success || problem) return;
        const saved = await save(parsed.data);
        if (saved) setTopics(saved.help.topics);
    };

    return (
        <form onSubmit={handleSubmit} className={CARD}>
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-white/[0.06] mb-4">
                <div>
                    <h2 className="text-base font-extrabold text-white">Preguntas frecuentes</h2>
                    <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                        Se muestran en Ayuda. Las de «Seguimiento» también salen en Rastreo.
                    </p>
                </div>
                <a href={INFO_ROUTES.help} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-white">
                    Ver página <ExternalLink className="w-3.5 h-3.5" />
                </a>
            </div>

            <details className="mb-4 text-xs sm:text-sm text-neutral-400">
                <summary className="cursor-pointer font-semibold text-neutral-200">Variables que se actualizan solas</summary>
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

            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                    type="button"
                    disabled={topics.length >= HELP_LIMITS.topics}
                    onClick={() => setTopics([...topics, { id: newTopicId(topics), title: '', items: [] }])}
                    className={SECONDARY}
                >
                    <Plus className="w-4 h-4" /> Agregar tema
                </button>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    {problem && <p role="alert" className="text-xs text-rose-400">{problem}</p>}
                    <button type="submit" disabled={saving || Boolean(problem)} className={PRIMARY}>
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Guardar preguntas
                    </button>
                </div>
            </div>
        </form>
    );
}
