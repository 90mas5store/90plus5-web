'use client';

import { CARD } from '@/components/admin/surfaces';
import FormFooter from '@/components/admin/ui/FormFooter';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON, HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import MarqueeBehavior from './MarqueeBehavior';
import MarqueePreview from './MarqueePreview';
import NoticeEditor from './NoticeEditor';
import { useMarqueeEditor } from './useMarqueeEditor';

const VARIABLES = '{proximo_cierre}, {plazo}, {dias_cierre} y {anticipo}';

/** Marquesina de la portada: cómo se ve, cómo se comporta y qué dice. */
export default function MarqueeTab() {
    const editor = useMarqueeEditor();
    const { settings, saving } = editor;

    if (editor.failed) {
        return (
            <section className={CARD}>
                <LoadFailed onRetry={editor.load} />
            </section>
        );
    }
    if (!settings) return <section className={CARD}><ListLoading label="Cargando la marquesina" /></section>;

    return (
        <section className={CARD}>
            <SectionHeader
                title="Marquesina"
                description="Sale un aviso a la vez, arriba de la portada. Con tres alcanza: entre más hay, menos se leen."
            />

            <form onSubmit={(event) => { event.preventDefault(); editor.save(); }} className="grid gap-6">
                <MarqueePreview settings={settings} />
                <MarqueeBehavior settings={settings} onChange={editor.update} />

                <div className="border-t border-white/[0.06] pt-5">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold text-white">Avisos · {settings.items.length}</h3>
                        <button type="button" onClick={editor.addItem} className={ADD_BUTTON}>Agregar</button>
                    </div>
                    <p className={`mb-4 mt-0.5 ${HINT}`}>
                        {VARIABLES} se llenan solos con las reglas de Cuentas y pagos.
                    </p>
                    <ul className="divide-y divide-white/[0.06]">
                        {settings.items.map((item, index) => (
                            <NoticeEditor
                                key={item.id}
                                item={item}
                                position={index}
                                total={settings.items.length}
                                onChange={(patch) => editor.updateItem(item.id, patch)}
                                onMove={(step) => editor.moveItem(index, step)}
                                onRemove={() => editor.removeItem(item.id)}
                            />
                        ))}
                    </ul>
                </div>

                <FormFooter saving={saving}>
                    <button type="button" onClick={editor.loadRecommended} className={TEXT_BUTTON}>Usar los recomendados</button>
                </FormFooter>
            </form>
        </section>
    );
}
