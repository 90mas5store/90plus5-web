'use client';

import { CARD, PRIMARY, SECONDARY } from '@/components/admin/surfaces';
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
                <p className="text-sm text-neutral-300">No se pudo cargar la marquesina.</p>
                <button type="button" onClick={editor.load} className={`${SECONDARY} mt-3`}>Reintentar</button>
            </section>
        );
    }
    if (!settings) return <section className={CARD}><p className="text-sm text-neutral-400">Cargando…</p></section>;

    return (
        <section className={CARD}>
            <div className="mb-4 border-b border-white/[0.06] pb-3.5">
                <h2 className="text-sm font-extrabold text-white sm:text-base">Marquesina de avisos</h2>
                <p className="mt-0.5 max-w-[75ch] text-xs leading-relaxed text-neutral-400">
                    Sale un aviso a la vez, arriba de la portada. Con tres alcanza: entre más hay, menos se leen.
                </p>
            </div>

            <form onSubmit={(event) => { event.preventDefault(); editor.save(); }} className="grid gap-6">
                <MarqueePreview settings={settings} />
                <MarqueeBehavior settings={settings} onChange={editor.update} />

                <div className="border-t border-white/[0.06] pt-5">
                    <h3 className="text-sm font-bold text-white">Avisos</h3>
                    <p className="mb-4 mt-0.5 text-xs leading-relaxed text-neutral-400">
                        {VARIABLES} se llenan solos con las reglas de Cuentas & Pagos.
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

                <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                    <button type="submit" disabled={saving} className={PRIMARY}>{saving ? 'Guardando…' : 'Guardar marquesina'}</button>
                    <button type="button" onClick={editor.addItem} className={SECONDARY}>Agregar aviso</button>
                    <button type="button" onClick={editor.loadRecommended} className={SECONDARY}>Usar los recomendados</button>
                </div>
            </form>
        </section>
    );
}
