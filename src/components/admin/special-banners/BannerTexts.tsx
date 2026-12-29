import { CARD, CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import BannerCopyAssistant from './BannerCopyAssistant';
import { withTitle, type SpecialBanner } from './types';
import type { BannerEditorState } from './useBannerEditor';

interface BannerTextsProps {
    editor: BannerEditorState;
    set: (patch: Partial<SpecialBanner>) => void;
}

export default function BannerTexts({ editor, set }: BannerTextsProps) {
    const { banner, setBanner, products } = editor;
    return (
        <section className={CARD}>
            <SectionHeader title="Textos" />
            <div className="grid gap-4">
                <Field label="Título">
                    {(id) => <input id={id} value={banner.title ?? ''} onChange={(event) => setBanner((prev) => withTitle(prev, event.target.value))} className={CONTROL} />}
                </Field>
                <Field label="Etiqueta" hint="Sale en negrita antes de la frase.">
                    {(id) => <input id={id} value={banner.badge_primary_text ?? ''} onChange={(event) => set({ badge_primary_text: event.target.value })} className={CONTROL} />}
                </Field>
                <Field label="Frase">
                    {(id) => <textarea id={id} rows={2} value={banner.subtitle ?? ''} onChange={(event) => set({ subtitle: event.target.value })} className={CONTROL} />}
                </Field>
                <Field label="Texto del botón">
                    {(id) => <input id={id} value={banner.button_text ?? ''} onChange={(event) => set({ button_text: event.target.value })} className={CONTROL} />}
                </Field>
                <BannerCopyAssistant
                    title={banner.title ?? ''}
                    shirts={(products ?? []).map(({ team_name, name }) => [team_name, name].filter(Boolean).join(' '))}
                    onApply={({ title, subtitle, badge }) => setBanner((prev) => ({ ...withTitle(prev, title), subtitle, badge_primary_text: badge }))}
                />
            </div>
        </section>
    );
}
