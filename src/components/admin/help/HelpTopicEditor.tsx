'use client';

import { useState } from 'react';
import { ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { INPUT, SECONDARY } from '@/components/admin/surfaces';
import { HELP_LIMITS, type HelpItem, type HelpTopic } from '@/lib/config/helpCenter';

const GHOST =
    'inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-white transition-colors disabled:opacity-40';

interface HelpTopicEditorProps {
    topic: HelpTopic;
    onChange: (topic: HelpTopic) => void;
    onRemove: () => void;
}

/** Un tema con sus preguntas. Los cambios se guardan con el botón del formulario. */
export default function HelpTopicEditor({ topic, onChange, onRemove }: HelpTopicEditorProps) {
    const { id, title, items } = topic;
    // Un tema recién agregado empieza abierto y no se cierra al escribir su nombre
    const [startsOpen] = useState(!title);
    const setItems = (next: HelpItem[]) => onChange({ ...topic, items: next });
    const patchItem = (index: number, patch: Partial<HelpItem>) =>
        setItems(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
    const moveUp = (index: number) =>
        setItems([...items.slice(0, index - 1), items[index], items[index - 1], ...items.slice(index + 1)]);

    return (
        <details className="group" open={startsOpen}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span className="text-sm font-bold text-white">
                    {title || 'Tema nuevo'}{' '}
                    <span className="font-normal text-neutral-400">
                        · {items.length} {items.length === 1 ? 'pregunta' : 'preguntas'}
                    </span>
                </span>
                <ChevronDown aria-hidden="true" className="w-4 h-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180" />
            </summary>

            <div className="pb-5">
                <label htmlFor={`topic-${id}`} className="block text-xs font-bold text-white mb-1.5">Nombre del tema</label>
                <input
                    id={`topic-${id}`}
                    maxLength={HELP_LIMITS.title}
                    value={title}
                    onChange={(e) => onChange({ ...topic, title: e.target.value })}
                    className={INPUT}
                />

                <ol className="mt-4 divide-y divide-white/[0.06]">
                    {items.map((item, index) => (
                        <li key={index} className="py-4 space-y-2">
                            <input
                                aria-label={`Pregunta ${index + 1}`}
                                placeholder="Pregunta"
                                maxLength={HELP_LIMITS.question}
                                value={item.question}
                                onChange={(e) => patchItem(index, { question: e.target.value })}
                                className={`${INPUT} font-bold`}
                            />
                            <textarea
                                aria-label={`Respuesta ${index + 1}`}
                                placeholder="Respuesta"
                                rows={3}
                                maxLength={HELP_LIMITS.answer}
                                value={item.answer}
                                onChange={(e) => patchItem(index, { answer: e.target.value })}
                                className={INPUT}
                            />
                            <div className="flex gap-5">
                                <button type="button" disabled={index === 0} onClick={() => moveUp(index)} className={GHOST}>
                                    <ArrowUp className="w-3.5 h-3.5" /> Subir
                                </button>
                                <button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} className={GHOST}>
                                    <Trash2 className="w-3.5 h-3.5" /> Quitar
                                </button>
                            </div>
                        </li>
                    ))}
                </ol>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                        type="button"
                        disabled={items.length >= HELP_LIMITS.items}
                        onClick={() => setItems([...items, { question: '', answer: '' }])}
                        className={SECONDARY}
                    >
                        <Plus className="w-4 h-4" /> Agregar pregunta
                    </button>
                    <button type="button" onClick={onRemove} className={GHOST}>
                        <Trash2 className="w-3.5 h-3.5" /> Quitar tema
                    </button>
                </div>
            </div>
        </details>
    );
}
