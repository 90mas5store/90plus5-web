import { Loader2 } from 'lucide-react';
import Portal from '@/components/ui/Portal';
import { PRIMARY } from '@/components/admin/surfaces';
import { ADD_BUTTON, TEXT_BUTTON } from '@/components/admin/ui/styles';

interface SaveBarProps {
    saving: boolean;
    saveLabel: string;
    onSave: () => void;
    onSaveAndNext?: () => void;
    onDiscard: () => void;
}

/** Solo aparece cuando hay algo por guardar. En el celular ocupa el lugar del menú de abajo. */
export default function SaveBar({ saving, saveLabel, onSave, onSaveAndNext, onDiscard }: SaveBarProps) {
    return (
        <Portal>
            <div
                role="region"
                aria-label="Cambios sin guardar"
                className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/[0.12] bg-[#0a0c10] pb-[env(safe-area-inset-bottom)] animate-in slide-in-from-bottom-2 fade-in duration-200 motion-reduce:animate-none md:left-72"
            >
                <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
                    <button type="button" onClick={onDiscard} disabled={saving} className={TEXT_BUTTON}>
                        Descartar
                    </button>
                    <div className="flex items-center gap-2">
                        {onSaveAndNext && (
                            <button type="button" onClick={onSaveAndNext} disabled={saving} className={ADD_BUTTON}>
                                Guardar y seguir
                            </button>
                        )}
                        <button type="button" onClick={onSave} disabled={saving} aria-busy={saving} className={`${PRIMARY} min-h-11 min-w-[6rem]`}>
                            {saving && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
                            {saveLabel}
                        </button>
                    </div>
                </div>
            </div>
        </Portal>
    );
}
