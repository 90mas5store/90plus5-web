import type { ReactNode } from 'react';
import { formatLegalDate } from '@/lib/config/site';

export interface LegalSection {
    id: string;
    title: string;
    content: ReactNode;
}

interface LegalDocumentProps {
    title: string;
    /** Lo esencial en pocas frases, antes del texto completo. */
    summary: ReactNode[];
    /** Las secciones vacías (null) no se muestran ni cuentan en la numeración. */
    sections: (LegalSection | null)[];
}

/** Política con resumen e índice. La numeración sale del orden de las secciones. */
export default function LegalDocument({ title, summary, sections }: LegalDocumentProps) {
    const visible = sections.filter((section): section is LegalSection => section !== null);

    return (
        <article>
            <h1>{title}</h1>
            <p className="!text-xs !text-neutral-400">Última actualización: {formatLegalDate()}</p>

            <section aria-labelledby="resumen">
                <h2 id="resumen" className="!mt-4">En resumen</h2>
                <ul>
                    {summary.map((item, index) => <li key={index}>{item}</li>)}
                </ul>
            </section>

            <nav aria-labelledby="indice">
                <h2 id="indice">En esta página</h2>
                <ol className="grid sm:grid-cols-2 gap-x-6">
                    {visible.map(({ id, title: sectionTitle }, index) => (
                        <li key={id} className="!pl-0">
                            <a href={`#${id}`} className="inline-flex min-h-11 items-center">{index + 1}. {sectionTitle}</a>
                        </li>
                    ))}
                </ol>
            </nav>

            {visible.map(({ id, title: sectionTitle, content }, index) => (
                <section key={id} id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-[calc(var(--header-height,4.5rem)+0.5rem)]">
                    <h2 id={`${id}-titulo`}>{index + 1}. {sectionTitle}</h2>
                    {content}
                </section>
            ))}
        </article>
    );
}
