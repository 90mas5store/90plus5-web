import Disclosure from '@/components/ui/Disclosure';
import type { HelpItem } from '@/lib/config/helpCenter';

/** Lista de preguntas plegadas. La usan Ayuda y Rastreo. */
export default function HelpItems({ items }: { items: HelpItem[] }) {
    return (
        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {items.map(({ question, answer }) => (
                <Disclosure
                    key={question}
                    summary={<span className="block py-3.5 text-sm sm:text-base font-bold leading-snug text-white">{question}</span>}
                >
                    <p className="max-w-[68ch] whitespace-pre-line pb-4 text-sm sm:text-[15px] leading-relaxed text-neutral-300">{answer}</p>
                </Disclosure>
            ))}
        </div>
    );
}
